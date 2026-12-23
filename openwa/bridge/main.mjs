// Runs OpenWA unchanged and connects it to Home Assistant:
// pairing page and MCP through ingress, events for received messages, sending through stdin.
import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer, request as httpRequest } from 'node:http'
import { createInterface } from 'node:readline'
import {
  allowedTools, clientKey, gatewayEnv, messageEvent, parseCommand, readOptions, refuse, rpcAnswer, sameSecret,
} from './lib.mjs'

const DATA = process.env.BRIDGE_DATA ?? '/app/data'
const GATEWAY = process.env.BRIDGE_GATEWAY_CMD ?? '/app/dist/main'
const CORE = process.env.BRIDGE_CORE_API ?? 'http://supervisor/core/api'
const TOKEN = process.env.SUPERVISOR_TOKEN ?? ''
const INGRESS = new Set((process.env.BRIDGE_INGRESS_ALLOWED ?? '172.30.32.2,127.0.0.1').split(','))
const UP = { host: '127.0.0.1', port: 2785 }
const HOOK_PORT = 8097
const BODY_LIMIT = 24 * 1024 * 1024

const log = (level, text) => console.log(`[${level}] bridge: ${text}`)
const page = readFileSync(new URL('./page.html', import.meta.url))
const pageJs = readFileSync(new URL('./page.js', import.meta.url))

let options
try {
  options = readOptions(JSON.parse(readFileSync(`${DATA}/options.json`, 'utf8')))
} catch (e) {
  log('ERROR', `options: ${e.message}`)
  process.exit(1)
}

// The admin key stays inside this container; it is only used to set things up.
const keyFile = `${DATA}/.bridge-admin-key`
if (!existsSync(keyFile)) writeFileSync(keyFile, randomBytes(32).toString('hex'), { mode: 0o600 })
const adminKey = readFileSync(keyFile, 'utf8').trim()
const hookSecret = randomBytes(24).toString('hex')

const sessions = new Map() // account name -> session id
let clientSecret = ''
let tools = new Set()
let ready = false

async function api(method, path, body, key = adminKey) {
  const r = await fetch(`http://${UP.host}:${UP.port}/api${path}`, {
    method,
    headers: { 'X-API-Key': key, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(60_000),
  })
  const text = await r.text()
  if (!r.ok) {
    const e = new Error(`${method} ${path.replace(/[0-9a-f-]{36}/g, '*')} answered ${r.status}`)
    e.status = r.status
    throw e
  }
  return text ? JSON.parse(text) : null
}

async function fire(type, data) {
  if (!TOKEN) return
  try {
    const r = await fetch(`${CORE}/events/${type}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      signal: AbortSignal.timeout(10_000),
    })
    if (!r.ok) log('WARN', `event ${type}: Home Assistant answered ${r.status}`)
  } catch (e) {
    log('WARN', `event ${type}: ${e.message}`)
  }
}

async function setup() {
  for (let i = 0; ; i++) {
    try { await api('GET', '/health/ready'); break } catch (e) {
      if (i >= 120) throw new Error(`OpenWA did not become ready (${e.message})`)
      await new Promise(r => setTimeout(r, 1000))
    }
  }
  const known = await api('GET', '/sessions')
  for (const name of options.accounts) {
    const s = known.find(k => k.name === name) ?? await api('POST', '/sessions', { name })
    sessions.set(name, s.id)
    for (const w of await api('GET', `/sessions/${s.id}/webhooks`)) {
      if (w.url.startsWith(`http://127.0.0.1:${HOOK_PORT}/`)) {
        await api('DELETE', `/sessions/${s.id}/webhooks/${w.id}`)
      }
    }
    await api('POST', `/sessions/${s.id}/webhooks`, {
      url: `http://127.0.0.1:${HOOK_PORT}/${encodeURIComponent(name)}`,
      events: ['session.status', ...(options.messageEvents ? ['message.received'] : [])],
      headers: { 'X-Bridge-Secret': hookSecret },
    })
  }
  // A fresh client key on every start always matches the current options.
  for (const k of await api('GET', '/auth/api-keys')) {
    if (k.name === 'ha-bridge-client') await api('DELETE', `/auth/api-keys/${k.id}`)
  }
  const created = await api('POST', '/auth/api-keys', clientKey(options, [...sessions.values()]))
  clientSecret = created.apiKey ?? created.key
  if (!clientSecret) throw new Error('OpenWA returned no client key')
  const list = await fetch(`http://${UP.host}:${UP.port}/mcp`, {
    method: 'POST',
    headers: { 'X-API-Key': clientSecret, 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' },
    body: '{"jsonrpc":"2.0","id":1,"method":"tools/list"}',
    signal: AbortSignal.timeout(60_000),
  })
  tools = allowedTools(rpcAnswer(await list.text()).result?.tools ?? [], options.allowSend)
  if (!tools.size) throw new Error('OpenWA offers no MCP tools')
  ready = true
  log('INFO', `ready: ${sessions.size} account(s), sending ${options.allowSend ? 'on' : 'off'}, ` +
    `${options.allowedChats.length ? options.allowedChats.length + ' allowed chat(s)' : 'all chats'}`)
}

function reply(res, status, body, type = 'application/json; charset=utf-8') {
  res.writeHead(status, {
    'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; " +
      "img-src data:; connect-src 'self'; frame-ancestors 'self'",
  })
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body))
}

async function readBody(req) {
  const chunks = []
  let size = 0
  for await (const c of req) {
    size += c.length
    if (size > BODY_LIMIT) throw Object.assign(new Error('too large'), { status: 413 })
    chunks.push(c)
  }
  return Buffer.concat(chunks)
}

/** Forwards POST /mcp with the restricted client key; the caller's own headers are not trusted. */
async function mcp(req, res) {
  if (req.method !== 'POST') return reply(res, 405, { error: 'POST only' })
  if (!ready) return reply(res, 503, { error: 'starting' })
  if (!/^application\/json/i.test(req.headers['content-type'] ?? '')) return reply(res, 415, { error: 'JSON only' })
  const body = await readBody(req)
  let rpc
  try { rpc = JSON.parse(body) } catch { return reply(res, 400, { error: 'invalid JSON' }) }
  const reason = refuse(rpc, tools)
  if (reason) return reply(res, 200, { jsonrpc: '2.0', id: rpc?.id ?? null, error: { code: -32601, message: reason } })
  const headers = {
    'Content-Type': 'application/json', Accept: 'application/json, text/event-stream',
    'Content-Length': body.length, 'X-API-Key': clientSecret,
  }
  const version = req.headers['mcp-protocol-version']
  if (version) headers['MCP-Protocol-Version'] = version
  const up = httpRequest({ ...UP, method: 'POST', path: '/mcp', headers }, r => {
    res.writeHead(r.statusCode, { 'Content-Type': r.headers['content-type'] ?? 'application/json', 'Cache-Control': 'no-store' })
    r.pipe(res)
  })
  up.setTimeout(120_000, () => up.destroy(new Error('timeout')))
  up.on('error', e => { if (!res.headersSent) reply(res, 502, { error: e.message }); else res.destroy() })
  up.end(body)
}

async function accountStatus(name, id) {
  const s = await api('GET', `/sessions/${id}`)
  let qr = null
  if (s.status === 'qr_ready') qr = (await api('GET', `/sessions/${id}/qr`).catch(() => null))?.qrCode ?? null
  return { name, id, status: s.status, connected: s.status === 'ready', qr, error: s.lastError ?? null }
}

const guard = handler => (req, res) => handler(req, res).catch(e => {
  log('WARN', `${req.method} request failed: ${e.message}`)
  if (!res.headersSent) reply(res, e.status ?? 502, { error: e.message })
})

// Ingress: Home Assistant has already checked the login (administrators only).
createServer(guard(async (req, res) => {
  if (!INGRESS.has(req.socket.remoteAddress?.replace('::ffff:', ''))) return reply(res, 403, { error: 'ingress only' })
  const path = new URL(req.url, 'http://x').pathname
  if (path === '/mcp') return mcp(req, res)
  if (req.method === 'GET' && path === '/') return reply(res, 200, page, 'text/html; charset=utf-8')
  if (req.method === 'GET' && path === '/page.js') return reply(res, 200, pageJs, 'text/javascript; charset=utf-8')
  if (req.method === 'GET' && path === '/status') {
    const accounts = ready ? await Promise.all([...sessions].map(([n, id]) => accountStatus(n, id))) : []
    return reply(res, 200, { ready, allow_send: options.allowSend, allowed_chats: options.allowedChats.length, accounts })
  }
  const m = /^\/accounts\/([A-Za-z0-9-]{3,50})\/(link|unlink)$/.exec(path)
  if (req.method === 'POST' && m) {
    // The custom header cannot be sent by a foreign website.
    if (req.headers['x-requested-with'] !== 'openwa-page') return reply(res, 403, { error: 'forbidden' })
    const id = sessions.get(m[1])
    if (!id) return reply(res, 404, { error: 'unknown account' })
    if (m[2] === 'unlink') await api('POST', `/sessions/${id}/logout`)
    else {
      await api('POST', `/sessions/${id}/stop`).catch(() => {})
      await api('POST', `/sessions/${id}/start`)
    }
    return reply(res, 200, { ok: true })
  }
  return reply(res, 404, { error: 'not found' })
})).listen(8099, '0.0.0.0')

// Optional MCP endpoint for clients that do not go through Home Assistant.
if (options.mcpToken) {
  createServer(guard(async (req, res) => {
    if (new URL(req.url, 'http://x').pathname !== '/mcp') return reply(res, 404, { error: 'not found' })
    const given = /^Bearer (.+)$/i.exec(req.headers.authorization ?? '')?.[1] ?? ''
    if (!sameSecret(given, options.mcpToken)) {
      await new Promise(r => setTimeout(r, 500))
      res.setHeader('WWW-Authenticate', 'Bearer')
      return reply(res, 401, { error: 'unauthorized' })
    }
    return mcp(req, res)
  })).listen(8098, '0.0.0.0')
}

// Webhooks of OpenWA, loopback only.
const seen = new Set()
createServer(guard(async (req, res) => {
  if (!sameSecret(req.headers['x-bridge-secret'] ?? '', hookSecret)) return reply(res, 403, { error: 'forbidden' })
  const account = decodeURIComponent(req.url.slice(1))
  const hook = JSON.parse(await readBody(req))
  reply(res, 200, { ok: true })
  if (hook.idempotencyKey) {
    if (seen.has(hook.idempotencyKey)) return
    seen.add(hook.idempotencyKey)
    if (seen.size > 1000) seen.delete(seen.values().next().value)
  }
  if (hook.event === 'session.status') {
    await fire('openwa_status', { account, status: hook.data?.status ?? null })
  } else if (hook.event === 'message.received' && !hook.data?.fromMe && !hook.data?.isStatusBroadcast) {
    const e = messageEvent(account, hook.data ?? {})
    if (!options.allowedChats.length || options.allowedChats.includes(e.chat_id)) await fire('openwa_message', e)
  }
})).listen(HOOK_PORT, '127.0.0.1')

// Commands from the action hassio.app_stdin. Texts and numbers are never logged.
createInterface({ input: process.stdin }).on('line', async line => {
  if (!line.trim()) return
  try {
    if (!options.allowSend) throw new Error('sending is switched off (option allow_send)')
    if (!ready) throw new Error('not ready yet')
    const c = parseCommand(line, options.accounts)
    await api('POST', `/sessions/${sessions.get(c.account)}/messages/send-text`, { chatId: c.chatId, text: c.text }, clientSecret)
    log('INFO', 'message sent')
  } catch (e) {
    log('WARN', `message not sent: ${e.message}`)
    await fire('openwa_send_failed', { reason: e.message })
  }
})

const child = spawn(process.execPath, [GATEWAY], {
  env: gatewayEnv(process.env, options, adminKey), stdio: ['ignore', 'inherit', 'inherit'],
})
child.on('exit', code => { log('ERROR', `OpenWA stopped (code ${code})`); process.exit(code || 1) })
for (const s of ['SIGTERM', 'SIGINT']) {
  process.on(s, () => { child.removeAllListeners('exit'); child.on('exit', () => process.exit(0)); child.kill('SIGTERM') })
}
setup().catch(e => { log('ERROR', e.message); child.kill('SIGTERM') })
