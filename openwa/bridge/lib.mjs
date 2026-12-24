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
    access: readAccess(raw.access, accounts),
    mqttEntities: raw.mqtt_entities !== false,
    notifyTargets: (raw.notify_targets ?? []).map(t => {
      const account = t.account || accounts[0]
      if (!accounts.includes(account)) throw new Error(`notify_targets: unknown account "${account}"`)
      return { name: String(t.name).trim(), account, chatId: chatId(t.to) }
    }),
    mcpToken: token,
    fullHistory: raw.full_history === true,
    retentionDays: Number(raw.retention_days ?? 0),
    downloadMedia: raw.download_media !== false,
    logLevel: raw.log_level ?? 'info',
  }
}

function readAccess(list, accounts) {
  return (list ?? []).map(a => {
    if (!accounts.includes(a.account)) throw new Error(`access: unknown account "${a.account}"`)
    return { user: String(a.user).trim().toLowerCase(), account: a.account }
  })
}

/** The Home Assistant user of an ingress request. The Supervisor sets these headers itself. */
export function requestUser(headers) {
  const h = n => Buffer.from(headers[n] ?? '', 'latin1').toString('utf8').trim()
  return {
    id: h('x-remote-user-id'),
    username: h('x-remote-user-name'),
    name: h('x-remote-user-display-name'),
    admin: h('x-remote-user-groups').split(',').includes('system-admin'),
  }
}

/**
 * Accounts a user may see. With entries in "access" only these count, for administrators too.
 * Without any entry administrators see everything and everybody else sees nothing.
 */
export function visibleAccounts(o, user) {
  if (!user.id) return []
  if (!o.access.length) return user.admin ? [...o.accounts] : []
  const names = [user.id, user.username, user.name].filter(Boolean).map(n => n.toLowerCase())
  return o.accounts.filter(a => o.access.some(e => e.account === a && names.includes(e.user)))
}

/** Topic and id part: lower case letters, digits and underscores; unique for different names. */
export function slug(name) {
  const plain = String(name).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')
  return plain === name ? plain : `${plain || 'x'}_${createHash('sha256').update(String(name)).digest('hex').slice(0, 6)}`
}

/** MQTT device discovery for one account. */
export function discovery(account, targets, allowSend, removed = []) {
  const a = slug(account)
  const uid = `openwa_${a}`
  const cmps = {
    connected: {
      p: 'binary_sensor', name: 'Connection', unique_id: `${uid}_connected`, device_class: 'connectivity',
      entity_category: 'diagnostic', state_topic: `openwa/${a}/connected`,
    },
    unread: {
      p: 'sensor', name: 'Unread messages', unique_id: `${uid}_unread`, icon: 'mdi:whatsapp',
      state_class: 'measurement', state_topic: `openwa/${a}/unread`,
    },
  }
  if (allowSend) {
    for (const t of targets.filter(t => t.account === account)) {
      const n = `notify_${slug(t.name)}`
      cmps[n] = { p: 'notify', name: t.name, unique_id: `${uid}_${n}`, command_topic: `openwa/${a}/${n}/send`, qos: 1 }
    }
  }
  // A component is only removed by Home Assistant when it is sent once with nothing but its platform.
  for (const [k, platform] of removed) if (!cmps[k]) cmps[k] = { p: platform }
  return {
    dev: { ids: [uid], name: `WhatsApp ${account}`, mf: 'OpenWA' },
    o: { name: 'OpenWA app', url: 'https://github.com/Janhsen/ha-addons/tree/main/openwa' },
    availability_topic: 'openwa/bridge/status',
    cmps,
  }
}

/**
 * WhatsApp can hold one person under two ids, the phone number and a privacy id (…@lid), and OpenWA lists both.
 * They become one chat with the number as id; OpenWA finds the messages of both under either id.
 */
export function mergeChats(list) {
  const digits = c => (c.isGroup ? '' : c.id.endsWith('@c.us') ? c.id.split('@')[0] : String(c.phone ?? '').replace(/\D/g, ''))
  const people = new Map()
  const out = []
  for (const c of list) {
    const phone = digits(c)
    const same = phone && people.get(phone)
    if (!same) {
      const own = { ...c }
      if (phone) people.set(phone, own)
      out.push(own)
      continue
    }
    const [newer, older] = c.timestamp > same.timestamp ? [c, same] : [same, c]
    Object.assign(same, {
      ...newer,
      id: `${phone}@c.us`, phone, name: newer.name || older.name,
      unreadCount: Math.max(newer.unreadCount ?? 0, older.unreadCount ?? 0),
      pinned: !!(newer.pinned || older.pinned), muted: !!(newer.muted || older.muted), archived: !!(newer.archived && older.archived),
      aliases: [...new Set([...(same.aliases ?? []), same.id, c.id])],
    })
  }
  return out
}

/** True when a chat may be shown with the option allowed_chats. */
export function chatAllowed(o, c) {
  return !o.allowedChats.length || o.allowedChats.includes(c.id) ||
    (!!c.phone && o.allowedChats.includes(`${String(c.phone).replace(/\D/g, '')}@c.us`))
}

/** Media types a browser may show inside the page; everything else is a download. */
export const inlineMedia = type => /^(image\/(jpeg|png|webp|gif)|video\/(mp4|webm|3gpp)|audio\/(ogg|mpeg|mp4|aac|wav|amr))$/.test(type)

/** Profile pictures come from WhatsApp's own servers only; "extra" is one more origin for the tests. */
export function pictureAllowed(url, extra) {
  let u
  try { u = new URL(url) } catch { return false }
  return (u.protocol === 'https:' && u.hostname.endsWith('.whatsapp.net')) || (!!extra && u.origin === extra)
}

export const FILE_LIMIT = 10 * 1024 * 1024

/** Checks a file from the page or a camera and picks the matching send route. */
export function outgoingFile(f) {
  const type = String(f?.type ?? '').split(';')[0].trim().toLowerCase() || 'application/octet-stream'
  if (!/^[a-z0-9.+-]{1,60}\/[a-z0-9.+-]{1,100}$/.test(type)) throw Object.assign(new Error('invalid file type'), { status: 400 })
  const data = String(f?.data ?? '')
  if (!data || !/^[A-Za-z0-9+/]+={0,2}$/.test(data)) throw Object.assign(new Error('invalid file'), { status: 400 })
  if (data.length * 0.75 > FILE_LIMIT) throw Object.assign(new Error('the file is larger than 10 MB'), { status: 413 })
  const route = /^image\/(jpeg|png|webp)$/.test(type) ? 'send-image' : type === 'video/mp4' ? 'send-video' : 'send-document'
  const filename = String(f.name ?? '').replace(/[\u0000-\u001f/\\]/g, '_').slice(-200) || 'file'
  return { route, body: { base64: data, mimetype: type, filename } }
}

/** Text templates of one account, as the page stores them. */
export function readTemplates(list) {
  if (!Array.isArray(list) || list.length > 30) throw Object.assign(new Error('at most 30 templates'), { status: 400 })
  return list.map(t => ({ name: String(t?.name ?? '').trim().slice(0, 40), text: String(t?.text ?? '').trim().slice(0, 1000) })).filter(t => t.text)
}

/** What the page shows about a person or a group. */
export function chatInfo(d) {
  if (!d.participants) return { phone: String(d.number ?? '').replace(/\D/g, '') || null, push: d.pushName ?? null, saved: d.isMyContact === true, blocked: d.isBlocked === true }
  return {
    description: d.description ?? null,
    members: d.participants.map(p => ({ id: p.id, name: p.name ?? null, phone: String(p.number ?? '').replace(/\D/g, '') || null, admin: p.isAdmin === true || p.isSuperAdmin === true })),
  }
}

/** One stored message or one live history message in the form the page uses. */
export function viewMessage(m) {
  const media = m.metadata?.media ?? m.media
  return {
    id: m.waMessageId ?? m.id,
    text: m.body ?? '',
    type: m.type,
    out: m.direction ? m.direction === 'outgoing' : m.fromMe === true,
    author: m.chatName ?? m.contact?.name ?? m.contact?.pushName ?? null,
    time: m.timestamp ?? (m.createdAt ? Math.floor(Date.parse(m.createdAt) / 1000) : 0),
    status: m.status ?? null,
    edited: m.metadata?.edited === true,
    quote: m.metadata?.quotedMessage ? String(m.metadata.quotedMessage.body ?? '') : null,
    reactions: Object.values(m.metadata?.reactions ?? {}).filter(r => typeof r === 'string' && r),
    media: !!(m.mediaPath || media?.data),
    mime: String(m.mediaMimetype ?? media?.mimetype ?? '').split(';')[0].trim().toLowerCase() || null,
    file: media?.filename ?? null,
    poll: m.metadata?.poll ? { name: String(m.metadata.poll.name ?? ''), options: (m.metadata.poll.options ?? []).map(String), multiple: m.metadata.poll.allowMultipleAnswers === true } : null,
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
    // Turns recordings of the page into voice messages.
    MEDIA_CONVERSION_ENABLED: String(o.allowSend),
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

const bad = text => Object.assign(new Error(text), { status: 400 })
/** Route and body for a location, a contact card or a poll. */
export function outgoingExtra(kind, b = {}) {
  const text = (value, max, name) => {
    const t = String(value ?? '').trim()
    if (!t || t.length > max) throw bad(`${name} must have 1 to ${max} characters`)
    return t
  }
  if (kind === 'location') {
    const place = placeOf({ location: { latitude: b.lat, longitude: b.lon } })
    if (!place) throw bad('invalid position')
    return { route: 'send-location', body: { latitude: place.lat, longitude: place.lon } }
  }
  if (kind === 'contact') {
    const number = String(b.number ?? '').replace(/\D/g, '')
    if (!/^[1-9]\d{6,14}$/.test(number)) throw bad('invalid number')
    return { route: 'send-contact', body: { contactName: text(b.name, 100, 'the name'), contactNumber: number } }
  }
  if (kind === 'poll') {
    const options = (Array.isArray(b.options) ? b.options : []).map(o => String(o ?? '').trim()).filter(Boolean)
    if (options.length < 2 || options.length > 12 || options.some(o => o.length > 100) || new Set(options).size < options.length) throw bad('a poll needs 2 to 12 different answers with at most 100 characters')
    return { route: 'send-poll', body: { name: text(b.question, 255, 'the question'), options, allowMultipleAnswers: b.multiple === true } }
  }
  throw bad('unknown kind')
}

/** Who wrote the last message of a chat, and how far it got. */
export function addState(list, messages) {
  const last = new Map()
  for (const m of messages ?? []) if (!((last.get(m.chatId)?.timestamp ?? 0) >= m.timestamp)) last.set(m.chatId, m)
  return list.map(c => {
    const m = [c.id, ...(c.aliases ?? [])].map(id => last.get(id)).filter(Boolean).sort((a, b) => b.timestamp - a.timestamp)[0]
    // An older stored message says nothing about the newer one of the list.
    if (!m || Math.abs(m.timestamp - c.timestamp) > 2) return c
    const v = viewMessage(m)
    return { ...c, last: { out: v.out, status: v.status, author: c.isGroup && !v.out ? v.author : null } }
  })
}

/** Coordinates of a shared location. */
export function placeOf(m) {
  const { latitude: lat, longitude: lon, description, address } = m.location ?? {}
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null
  return { lat, lon, name: String(description || address || '').slice(0, 200), time: m.timestamp ?? Math.floor(Date.now() / 1000) }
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
    ...(placeOf(m) ? { latitude: m.location.latitude, longitude: m.location.longitude } : {}),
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
  const image = c.image == null || c.image === '' ? null : String(c.image)
  if (image && !/^(camera|image)\.[a-z0-9_]+$/.test(image)) throw new Error('"image" must be a camera or image entity')
  if (image ? text.length > 1024 : !text.trim() || text.length > 4096) throw new Error('"message" must have 1 to 4096 characters (with "image" at most 1024)')
  const account = c.account ?? accounts[0]
  if (!accounts.includes(account)) throw new Error('unknown "account"')
  return { account, chatId: chatId(c.to), text, image }
}
