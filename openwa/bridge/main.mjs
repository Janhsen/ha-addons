// Runs OpenWA unchanged and connects it to Home Assistant:
// chat page and MCP through ingress, entities over MQTT, events for received messages, sending through stdin.
import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer, request as httpRequest } from 'node:http'
import { createInterface } from 'node:readline'
import {
  allowedTools, chatAllowed, chatId, chatInfo, clientKey, gatewayEnv, inlineMedia, mergeChats, messageEvent, outgoingFile, parseCommand, pictureAllowed, readOptions, readTemplates,
  refuse, requestUser, rpcAnswer, sameSecret, viewMessage, visibleAccounts, addState, outgoingExtra, placeOf,
} from './lib.mjs'
import { startMqtt } from './mqtt.mjs'

const DATA = process.env.BRIDGE_DATA ?? '/app/data'
const GATEWAY = process.env.BRIDGE_GATEWAY_CMD ?? '/app/dist/main'
const CORE = process.env.BRIDGE_CORE_API ?? 'http://supervisor/core/api'
const TOKEN = process.env.SUPERVISOR_TOKEN ?? ''
const INGRESS = new Set((process.env.BRIDGE_INGRESS_ALLOWED ?? '172.30.32.2,127.0.0.1').split(','))
const UP = { host: '127.0.0.1', port: 2785 }
const HOOK_PORT = 8097
const BODY_LIMIT = 24 * 1024 * 1024

const log = (level, text) => console.log(`[${level}] bridge: ${text}`)
const asset = (file, type) => [readFileSync(new URL(`./${file}`, import.meta.url)), `${type}; charset=utf-8`]
const ASSETS = {
  '/': asset('page.html', 'text/html'),
  '/page.js': asset('page.js', 'text/javascript'),
  '/panels.js': asset('panels.js', 'text/javascript'),
  '/page.css': asset('page.css', 'text/css'),
}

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
let clientSecret = '' // all accounts
const scopedSecrets = new Map() // set of accounts -> key limited to them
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

/** A key that reaches only the given accounts. OpenWA itself enforces the limit. */
async function scopedKey(accounts) {
  const id = [...accounts].sort().join(',')
  if (!scopedSecrets.has(id)) {
    const pending = api('POST', '/auth/api-keys', clientKey(options, accounts.map(a => sessions.get(a)))).then(k => {
      if (!k?.apiKey) throw new Error('OpenWA returned no client key')
      return k.apiKey
    })
    pending.catch(() => scopedSecrets.delete(id))
    scopedSecrets.set(id, pending)
  }
  return scopedSecrets.get(id)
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
      events: ['session.status', 'poll.vote', ...(options.messageEvents || options.mqttEntities ? ['message.received'] : [])],
      headers: { 'X-Bridge-Secret': hookSecret },
    })
  }
  // A fresh client key on every start always matches the current options.
  for (const k of await api('GET', '/auth/api-keys')) {
    if (k.name === 'ha-bridge-client') await api('DELETE', `/auth/api-keys/${k.id}`)
  }
  clientSecret = await scopedKey([...sessions.keys()])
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

function reply(res, status, body, type = 'application/json; charset=utf-8', cache = 'no-store') {
  res.writeHead(status, {
    'Content-Type': type, 'Cache-Control': cache, 'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; " +
      "img-src 'self' data:; media-src 'self'; connect-src 'self'; frame-ancestors 'self'",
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
async function mcp(req, res, secret) {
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
    'Content-Length': body.length, 'X-API-Key': secret,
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
  return { name, id, status: s.status, connected: s.status === 'ready', phone: String(s.phone ?? '').replace(/\D/g, '') || null, push: s.pushName ?? null, qr, error: s.lastError ?? null }
}

// OpenWA stores a shared location without its coordinates; only the event of the new message has them.
const placeFile = `${DATA}/.bridge-places.json`
let places = {}
try { places = JSON.parse(readFileSync(placeFile, 'utf8')) } catch { /* none yet */ }
function keepPlace(account, m) {
  const place = placeOf(m)
  if (!place || !m.id) return
  const oldest = options.retentionDays ? Date.now() / 1000 - options.retentionDays * 86400 : 0
  const list = Object.entries({ ...places[account], [m.id]: place }).filter(([, p]) => p.time > oldest)
  places[account] = Object.fromEntries(list.slice(-500))
  writeFileSync(placeFile, JSON.stringify(places), { mode: 0o600 })
}

// Votes arrive as events only. Kept for the last 200 polls of an account, without names on the page.
const voteFile = `${DATA}/.bridge-votes.json`
let votes = {}
try { votes = JSON.parse(readFileSync(voteFile, 'utf8')) } catch { /* none yet */ }
function keepVote(account, v) {
  if (!v.pollMessageId || !v.voterId || !Array.isArray(v.selectedOptions)) return
  const polls = (votes[account] ??= {})
  const poll = { ...polls[v.pollMessageId], [v.voterId]: v.selectedOptions.map(String) }
  delete polls[v.pollMessageId]
  polls[v.pollMessageId] = poll
  votes[account] = Object.fromEntries(Object.entries(polls).slice(-200))
  writeFileSync(voteFile, JSON.stringify(votes), { mode: 0o600 })
}

/** Where Home Assistant sees the signed-in user, for the case that the browser gives no position. */
async function ownPosition(user) {
  const r = await fetch(`${CORE}/states`, { headers: { Authorization: `Bearer ${TOKEN}` }, signal: AbortSignal.timeout(15_000) })
  if (!r.ok) throw new Error(`Home Assistant answered ${r.status}`)
  const me = (await r.json()).find(s => s.entity_id.startsWith('person.') && user.id && s.attributes?.user_id === user.id)
  const place = placeOf({ location: me?.attributes })
  if (!place) throw Object.assign(new Error('no position known'), { status: 404 })
  return { lat: place.lat, lon: place.lon, accuracy: me.attributes.gps_accuracy ?? null, time: Math.floor(Date.parse(me.last_updated) / 1000) }
}

const guard = handler => (req, res) => handler(req, res).catch(e => {
  log('WARN', `${req.method} request failed: ${e.message}`)
  if (!res.headersSent) reply(res, e.status ?? 502, { error: e.message })
})

const phones = new Map() // privacy id -> { phone, until }

/** Phone number behind a privacy id, if OpenWA knows it. Reads only what is stored there. */
async function phoneOf(account, id) {
  const known = phones.get(id)
  if (known && known.until > Date.now()) return known.phone
  const r = await api('GET', `/sessions/${sessions.get(account)}/contacts/${encodeURIComponent(id)}/phone`).catch(() => null)
  const phone = String(r?.phone ?? '').replace(/\D/g, '') || null
  phones.set(id, { phone, until: Date.now() + (phone ? 24 : 0.25) * 3600_000 })
  return phone
}

async function chats(account) {
  const list = (await api('GET', `/sessions/${sessions.get(account)}/chats?limit=1000`)).filter(c => ['individual', 'group'].includes(c.kind))
  for (const c of list) if (!c.phone && c.id.endsWith('@lid')) c.phone = await phoneOf(account, c.id) ?? undefined
  return mergeChats(list).filter(c => chatAllowed(options, c))
}

/** The chat list knows neither who wrote last nor the state; the newest stored messages do. */
async function chatsWithState(account, key) {
  const [list, recent] = await Promise.all([
    chats(account),
    api('GET', `/sessions/${sessions.get(account)}/messages?limit=100&orderBy=timestamp`, null, key).catch(() => ({ messages: [] })),
  ])
  return addState(list, recent.messages)
}

const chatParam = value => {
  if (!/^[0-9A-Za-z._:-]{3,80}@(c\.us|g\.us|lid)$/.test(value ?? '')) throw Object.assign(new Error('invalid chat'), { status: 400 })
  return value
}

const pictures = new Map() // account and chat -> { until, type, data }; data is null without a picture
let pictureQueue = Promise.resolve()
let picturePause = 0

/** Profile picture of a chat. One lookup at a time, because WhatsApp limits them. */
function picture(account, chat) {
  const run = pictureQueue.then(async () => {
    const id = `${account} ${chat}`
    const known = pictures.get(id)
    if (known && known.until > Date.now()) return known
    if (picturePause > Date.now()) throw Object.assign(new Error('pictures are paused'), { status: 503 })
    const found = { until: Date.now() + 6 * 3600_000, type: '', data: null }
    let url
    try {
      url = (await api('GET', `/sessions/${sessions.get(account)}/contacts/${encodeURIComponent(chat)}/profile-picture`, null, await scopedKey([account]))).url
    } catch (e) {
      if (e.status !== 403 && e.status !== 404) { picturePause = Date.now() + 60_000; throw e }
    }
    if (url && pictureAllowed(url, process.env.BRIDGE_PICTURE_ORIGIN)) {
      const r = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(15_000) })
      const type = (r.headers.get('content-type') ?? '').split(';')[0].toLowerCase()
      if (r.ok && /^image\/(jpeg|png|webp)$/.test(type) && Number(r.headers.get('content-length') ?? 0) < 2_000_000) {
        Object.assign(found, { type, data: Buffer.from(await r.arrayBuffer()) })
      }
    }
    pictures.set(id, found)
    if (pictures.size > 500) pictures.delete(pictures.keys().next().value)
    return found
  })
  pictureQueue = run.catch(() => {})
  return run
}

// Text templates per account, written by the page.
const templateFile = `${DATA}/.bridge-templates.json`
let templates = {}
try { if (existsSync(templateFile)) templates = JSON.parse(readFileSync(templateFile, 'utf8')) } catch { /* start empty */ }

/** Changes of a chat that WhatsApp also shows on the phone. */
const CHAT_CHANGES = {
  pin: on => ['pin', { pin: on }],
  archive: on => ['archive', { archive: on }],
  mute: on => ['mute', { muteUntil: on ? Date.now() + 10 * 365 * 86400_000 : null }],
  unread: () => ['unread', {}],
}

/** Requests of the page for one account. The user's right to see it has been checked before. */
async function accountRequest(req, res, account, action, query) {
  const id = sessions.get(account)
  const key = await scopedKey([account])
  if (req.method === 'GET') {
    if (action === 'chats') return reply(res, 200, await chatsWithState(account, key))
    if (action === 'messages') {
      const chat = chatParam(query.get('chat'))
      const offset = Math.max(0, Number.parseInt(query.get('offset') ?? '0', 10) || 0)
      const r = await api('GET', `/sessions/${id}/messages?limit=50&offset=${offset}&chatId=${encodeURIComponent(chat)}`, null, key)
      let list = r.messages
      // Nothing stored yet, e.g. right after linking: ask WhatsApp for the last messages.
      if (!r.total) {
        list = await api('GET', `/sessions/${id}/messages/${encodeURIComponent(chat)}/history?limit=50`, null, key).catch(() => [])
        list.sort((a, b) => b.timestamp - a.timestamp)
      }
      return reply(res, 200, { total: r.total, messages: list.map(m => { const v = viewMessage(m); return { ...v, place: places[account]?.[v.id] ?? null, votes: Object.values(votes[account]?.[v.id] ?? {}) } }) })
    }
    if (action === 'search') {
      const q = new URLSearchParams({ q: String(query.get('q') ?? '').slice(0, 200), sessionId: id, limit: '50' })
      if (query.get('chat')) q.set('chatId', chatParam(query.get('chat')))
      const r = await api('GET', `/search?${q}`, null, key)
      return reply(res, 200, r.hits.map(h => ({ chat: h.chatId, text: h.body, time: h.timestamp, out: h.direction === 'outgoing' })))
    }
    if (action === 'templates') return reply(res, 200, templates[account] ?? [])
    if (action === 'info') {
      const chat = chatParam(query.get('chat'))
      return reply(res, 200, chatInfo(await api('GET', `/sessions/${id}/${chat.endsWith('@g.us') ? 'groups' : 'contacts'}/${encodeURIComponent(chat)}`, null, key)))
    }
    if (action === 'check') {
      const r = await api('GET', `/sessions/${id}/contacts/check/${chatId(query.get('number')).split('@')[0]}`, null, key)
      return reply(res, 200, { chat: r.exists ? r.whatsappId : null })
    }
    if (action === 'picture') {
      const p = await picture(account, chatParam(query.get('chat')))
      return p.data ? reply(res, 200, p.data, p.type, 'private, max-age=21600') : reply(res, 204, '')
    }
    if (action === 'media') {
      const path = `/sessions/${id}/messages/${encodeURIComponent(chatParam(query.get('chat')))}/${encodeURIComponent(query.get('id') ?? '')}/media`
      const r = await fetch(`http://${UP.host}:${UP.port}/api${path}`, { headers: { 'X-API-Key': key }, signal: AbortSignal.timeout(60_000) })
      if (!r.ok) return reply(res, r.status === 404 ? 404 : 502, { error: 'no media' })
      const type = (r.headers.get('content-type') ?? '').split(';')[0].toLowerCase()
      if (inlineMedia(type)) res.setHeader('Content-Disposition', 'inline')
      else res.setHeader('Content-Disposition', r.headers.get('content-disposition') ?? 'attachment')
      return reply(res, 200, Buffer.from(await r.arrayBuffer()), inlineMedia(type) ? type : 'application/octet-stream')
    }
  } else if (req.method === 'POST') {
    // The custom header cannot be sent by a foreign website.
    if (req.headers['x-requested-with'] !== 'openwa-page') return reply(res, 403, { error: 'forbidden' })
    if (action === 'unlink') await api('POST', `/sessions/${id}/logout`)
    else if (action === 'link') {
      await api('POST', `/sessions/${id}/stop`).catch(() => {})
      await api('POST', `/sessions/${id}/start`)
    } else if (['send', 'read', 'react', 'edit', 'delete', 'extra', 'forward', 'block', 'templates'].includes(action) || Object.hasOwn(CHAT_CHANGES, action)) {
      let body
      try { body = JSON.parse(await readBody(req)) } catch { return reply(res, 400, { error: 'invalid JSON' }) }
      if (action === 'templates') {
        templates[account] = readTemplates(body.templates)
        writeFileSync(templateFile, JSON.stringify(templates), { mode: 0o600 })
        return reply(res, 200, { ok: true })
      }
      const chat = action === 'send' && !String(body.chat).includes('@') ? chatId(body.chat) : chatParam(body.chat)
      if (Object.hasOwn(CHAT_CHANGES, action)) {
        const [path, change] = CHAT_CHANGES[action](body.on === true)
        const done = await api('POST', `/sessions/${id}/chats/${path}`, { chatId: chat, ...change }, key)
        if (done?.success === false) return reply(res, 409, { error: 'WhatsApp did not accept the change' })
      } else if (action === 'block') {
        if (chat.endsWith('@g.us')) return reply(res, 400, { error: 'not a contact' })
        await api(body.on === true ? 'POST' : 'DELETE', `/sessions/${id}/contacts/${encodeURIComponent(chat)}/block`, null, key)
      } else if (action === 'read') await api('POST', `/sessions/${id}/chats/read`, { chatId: chat }, key)
      else {
        if (!options.allowSend) return reply(res, 403, { error: 'sending is switched off' })
        const messageId = value => {
          if (!/^[A-Za-z0-9_.:@-]{1,200}$/.test(value)) throw Object.assign(new Error('invalid message'), { status: 400 })
          return value
        }
        if (action === 'react') {
          const emoji = String(body.emoji ?? '')
          if (emoji && !/^\p{Extended_Pictographic}[\p{Emoji}\u200d\ufe0f]{0,12}$/u.test(emoji)) return reply(res, 400, { error: 'invalid emoji' })
          await api('POST', `/sessions/${id}/messages/react`, { chatId: chat, messageId: messageId(String(body.id ?? '')), emoji }, key)
        } else if (action === 'edit') {
          const text = String(body.text ?? '')
          if (!text.trim() || text.length > 4096) return reply(res, 400, { error: 'the text must have 1 to 4096 characters' })
          await api('POST', `/sessions/${id}/messages/edit`, { chatId: chat, messageId: messageId(String(body.id ?? '')), body: text }, key)
        } else if (action === 'delete') {
          await api('POST', `/sessions/${id}/messages/delete`, { chatId: chat, messageId: messageId(String(body.id ?? '')), forEveryone: body.everyone === true }, key)
        } else if (action === 'extra') {
          const { route, body: extra } = outgoingExtra(body.kind, body)
          const sent = await api('POST', `/sessions/${id}/messages/${route}`, { chatId: chat, ...extra }, key)
          if (body.kind === 'location') keepPlace(account, { id: sent?.messageId ?? sent?.id, location: extra })
          log('INFO', 'message sent')
        } else if (action === 'forward') {
          await api('POST', `/sessions/${id}/messages/forward`, { fromChatId: chat, toChatId: chatParam(body.to), messageId: messageId(String(body.id ?? '')) }, key)
        } else await send(account, chat, String(body.text ?? ''), { file: body.file, quote: body.quote ? messageId(String(body.quote)) : null })
      }
    } else return reply(res, 404, { error: 'not found' })
    return reply(res, 200, { ok: true })
  }
  return reply(res, 404, { error: 'not found' })
}

async function send(account, chat, text, { file, quote } = {}) {
  if (!options.allowSend) throw new Error('sending is switched off (option allow_send)')
  if (!ready) throw new Error('not ready yet')
  const limit = file ? 1024 : 4096
  if ((!file && !text.trim()) || text.length > limit) throw Object.assign(new Error(`the text must have 1 to ${limit} characters`), { status: 400 })
  const to = { chatId: chat, ...(quote ? { quotedMessageId: quote } : {}) }
  const { route, body } = file ? outgoingFile(file) : { route: 'send-text', body: { text } }
  if (file?.voice === true) {
    // Browsers record WebM or MP4; WhatsApp plays only Ogg/Opus as a voice message.
    const voice = await api('POST', `/sessions/${sessions.get(account)}/media/convert/voice`, { base64: body.base64 }, await scopedKey([account]))
    await api('POST', `/sessions/${sessions.get(account)}/messages/send-audio`, { ...to, base64: voice.base64, mimetype: voice.mimetype, ptt: true }, await scopedKey([account]))
    return log('INFO', 'message sent')
  }
  if (file && text.trim()) body.caption = text
  await api('POST', `/sessions/${sessions.get(account)}/messages/${route}`, { ...to, ...body }, await scopedKey([account]))
  log('INFO', 'message sent')
}

/** The current picture of a camera or image entity. Home Assistant answers with the rights of this app. */
async function entityPicture(entity) {
  const r = await fetch(`${CORE}/${entity.split('.')[0]}_proxy/${entity}`, { headers: { Authorization: `Bearer ${TOKEN}` }, signal: AbortSignal.timeout(30_000) })
  const type = r.headers.get('content-type') ?? ''
  if (!r.ok || !type.startsWith('image/')) throw new Error(`no picture from the entity (Home Assistant answered ${r.status})`)
  return { type, name: 'picture', data: Buffer.from(await r.arrayBuffer()).toString('base64') }
}

// Ingress: Home Assistant has checked the login. The Supervisor names the user, the bridge decides what they see.
createServer(guard(async (req, res) => {
  if (!INGRESS.has(req.socket.remoteAddress?.replace('::ffff:', ''))) return reply(res, 403, { error: 'ingress only' })
  const { pathname: path, searchParams: query } = new URL(req.url, 'http://x')
  if (req.method === 'GET' && ASSETS[path]) return reply(res, 200, ...ASSETS[path])
  const user = requestUser(req.headers)
  const visible = visibleAccounts(options, user)
  if (path === '/status' && req.method === 'GET') {
    const accounts = ready ? await Promise.all(visible.map(n => accountStatus(n, sessions.get(n)))) : []
    return reply(res, 200, {
      ready, user: user.name || user.username || null, allow_send: options.allowSend,
      allowed_chats: options.allowedChats.length, media: options.downloadMedia, retention: options.retentionDays, accounts,
    })
  }
  if (!visible.length) return reply(res, 403, { error: 'no account is assigned to this Home Assistant user (option access)' })
  if (!ready) return reply(res, 503, { error: 'starting' })
  if (path === '/mcp') return mcp(req, res, await scopedKey(visible))
  const m = /^\/accounts\/([A-Za-z0-9-]{3,50})\/([a-z]+)$/.exec(path)
  if (!m || !visible.includes(m[1])) return reply(res, 404, { error: 'not found' })
  if (m[2] === 'position' && req.method === 'GET') return reply(res, 200, await ownPosition(user))
  return accountRequest(req, res, m[1], m[2], query)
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
    return mcp(req, res, clientSecret)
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
    mqtt?.refresh(account)
  } else if (hook.event === 'poll.vote') keepVote(account, hook.data ?? {})
  else if (hook.event === 'message.received' && !options.messageEvents) {
    keepPlace(account, hook.data ?? {})
    mqtt?.refresh(account)
  } else if (hook.event === 'message.received' && !hook.data?.fromMe && !hook.data?.isStatusBroadcast) {
    mqtt?.refresh(account)
    keepPlace(account, hook.data ?? {})
    const e = messageEvent(account, hook.data ?? {})
    if (!options.allowedChats.length || chatAllowed(options, { id: e.chat_id, phone: hook.data.senderPhone && !e.is_group ? hook.data.senderPhone : null })) await fire('openwa_message', e)
  }
})).listen(HOOK_PORT, '127.0.0.1')

// Commands from the action hassio.app_stdin. Texts and numbers are never logged.
createInterface({ input: process.stdin }).on('line', async line => {
  if (!line.trim()) return
  try {
    const c = parseCommand(line, options.accounts)
    await send(c.account, c.chatId, c.text, { file: c.image ? await entityPicture(c.image) : null })
  } catch (e) {
    log('WARN', `message not sent: ${e.message}`)
    await fire('openwa_send_failed', { reason: e.message })
  }
})

let mqtt = null

const child = spawn(process.execPath, [GATEWAY], {
  env: gatewayEnv(process.env, options, adminKey), stdio: ['ignore', 'inherit', 'inherit'],
})
child.on('exit', code => { log('ERROR', `OpenWA stopped (code ${code})`); process.exit(code || 1) })
for (const s of ['SIGTERM', 'SIGINT']) {
  process.on(s, () => { child.removeAllListeners('exit'); child.on('exit', () => process.exit(0)); child.kill('SIGTERM') })
}
setup().then(async () => {
  if (!options.mqttEntities) return
  mqtt = await startMqtt({
    options, log, dataDir: DATA, token: TOKEN,
    status: async account => {
      const s = await api('GET', `/sessions/${sessions.get(account)}`)
      const connected = s.status === 'ready'
      // Without a connection the number of unread messages is not known.
      const unread = connected ? (await chats(account)).filter(c => !c.archived).reduce((n, c) => n + (c.unreadCount > 0 ? c.unreadCount : 0), 0) : null
      return { connected, unread }
    },
    send: async (target, text) => {
      try { await send(target.account, target.chatId, text) } catch (e) {
        log('WARN', `message not sent: ${e.message}`)
        await fire('openwa_send_failed', { reason: e.message })
      }
    },
  }).catch(e => { log('WARN', `MQTT: ${e.message}`); return null })
}).catch(e => { log('ERROR', e.message); child.kill('SIGTERM') })
