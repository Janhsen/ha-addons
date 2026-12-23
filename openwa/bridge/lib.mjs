// Pure helpers, covered by tests/lib.test.mjs.
import { createHash, timingSafeEqual } from 'node:crypto'

/** Turns "+49 170 1234567", "491701234567" or a WhatsApp chat id into a chat id. */
export function chatId(value) {
  const s = String(value ?? '').trim()
  if (/^[0-9][0-9-]{4,40}@(c\.us|g\.us|lid)$/.test(s)) return s
  const digits = s.replace(/^\+/, '').replace(/[\s()/.-]/g, '')
  if (/^[1-9][0-9]{6,14}$/.test(digits)) return `${digits}@c.us`
  throw new Error('invalid chat: use a number with country code or a chat id')
}

export function readOptions(raw) {
  const accounts = [...new Set((raw.accounts ?? []).map(a => String(a).trim()).filter(Boolean))]
  if (!accounts.length) accounts.push('default')
  const token = raw.mcp_token ?? ''
  if (token && token.length < 32) throw new Error('mcp_token must have at least 32 characters')
  return {
    accounts,
    allowSend: raw.allow_send === true,
    allowedChats: (raw.allowed_chats ?? []).filter(c => String(c).trim()).map(chatId),
    messageEvents: raw.message_events !== false,
    mcpToken: token,
    fullHistory: raw.full_history === true,
    retentionDays: Number(raw.retention_days ?? 0),
    downloadMedia: raw.download_media !== false,
    logLevel: raw.log_level ?? 'info',
  }
}

/** Environment of the OpenWA process. The Supervisor token is never passed on. */
export function gatewayEnv(base, o, adminKey) {
  const env = { ...base }
  for (const k of Object.keys(env)) if (/^(SUPERVISOR|HASSIO)_/.test(k)) delete env[k]
  return Object.assign(env, {
    NODE_ENV: 'production',
    PORT: '2785',
    ENGINE_TYPE: 'baileys',
    // Otherwise the phone gets no more WhatsApp notifications while the gateway runs.
    BAILEYS_MARK_ONLINE_ON_CONNECT: 'false',
    BAILEYS_SYNC_FULL_HISTORY: String(o.fullHistory),
    API_MASTER_KEY: adminKey,
    AUTO_START_SESSIONS: 'true',
    MCP_ENABLED: 'true',
    MCP_READONLY: String(!o.allowSend),
    SERVE_DASHBOARD: 'false',
    ENABLE_SWAGGER: 'false',
    UPDATE_CHECK_ENABLED: 'false',
    SSRF_ALLOWED_HOSTS: '127.0.0.1',
    MESSAGE_RETENTION_DAYS: String(o.retentionDays),
    MEDIA_DOWNLOAD_ENABLED: String(o.downloadMedia),
    LOG_LEVEL: o.logLevel,
  })
}

// Write tools that count as sending. All other write tools (groups, contacts, labels, ...) stay blocked.
const SEND_TOOLS = /^Message(Send[A-Z]\w*|Reply|React|Forward)$/

/** Names of the tools a client may call, from the answer to tools/list. */
export function allowedTools(tools, allowSend) {
  return new Set(tools
    .filter(t => t.annotations?.readOnlyHint === true || (allowSend && SEND_TOOLS.test(t.name)))
    .map(t => t.name))
}

/** Returns the reason why an MCP message is refused, or null. */
export function refuse(rpc, allowed) {
  if (!rpc || typeof rpc !== 'object' || Array.isArray(rpc)) return 'send one JSON-RPC message per request'
  if (rpc.method === 'tools/call' && !allowed.has(rpc.params?.name)) return 'this tool is not allowed'
  return null
}

/** The JSON-RPC answer inside a plain or event-stream body. */
export function rpcAnswer(text) {
  const data = text.split('\n').find(l => l.startsWith('data:'))
  return JSON.parse(data ? data.slice(5) : text)
}

export function clientKey(o, sessionIds) {
  return {
    name: 'ha-bridge-client',
    // Upstream asks for this role even to search. What a client may do is limited by allowedTools(),
    // by MCP_READONLY and by the scopes below; the key itself never leaves the container.
    role: 'operator',
    allowedSessions: sessionIds,
    ...(o.allowedChats.length ? { allowedChats: o.allowedChats } : {}),
  }
}

/** Home Assistant event data for a received message. */
export function messageEvent(account, m) {
  return {
    account,
    chat_id: m.chatId ?? m.from,
    sender: m.author ?? m.from,
    sender_name: m.contact?.name ?? m.contact?.pushName ?? null,
    text: m.body ?? '',
    type: m.type ?? null,
    is_group: m.isGroup === true,
    message_id: m.id,
    timestamp: m.timestamp ?? null,
  }
}

export function sameSecret(a, b) {
  const h = v => createHash('sha256').update(String(v)).digest()
  return timingSafeEqual(h(a), h(b))
}

/** One command from hassio.app_stdin. */
export function parseCommand(line, accounts) {
  let c
  try { c = JSON.parse(line) } catch { throw new Error('input is not valid JSON') }
  if (!c || typeof c !== 'object') throw new Error('input must be an object with "to" and "message"')
  const text = String(c.message ?? '')
  if (!text.trim() || text.length > 4096) throw new Error('"message" must have 1 to 4096 characters')
  const account = c.account ?? accounts[0]
  if (!accounts.includes(account)) throw new Error('unknown "account"')
  return { account, chatId: chatId(c.to), text }
}
