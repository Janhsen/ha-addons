// Stand-in for OpenWA with invented chats, for the bridge tests and for looking at the page without WhatsApp.
import { createServer } from 'node:http'

const now = Math.floor(Date.now() / 1000)
const picture = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkaPhfDwAEhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')
const chat = (id, name, extra) => ({ id, name, isGroup: id.endsWith('@g.us'), kind: id.endsWith('@g.us') ? 'group' : 'individual', unreadCount: 0, timestamp: now - 60, lastMessage: 'See you later', lastMessageType: 'text', archived: false, pinned: false, muted: false, ...extra })
const msg = (chatId, i, body, extra) => ({ id: `r${i}`, waMessageId: `W${i}`, chatId, body, type: 'text', direction: 'incoming', timestamp: now - (200 - i) * 600, status: 'delivered', from: chatId, to: 'me', createdAt: '', ...extra })
// Stands for WhatsApp's picture server.
createServer((req, res) => { res.writeHead(200, { 'Content-Type': 'image/png' }); res.end(picture) }).listen(2786, '127.0.0.1')
const keys = new Map([[process.env.API_MASTER_KEY, null]])
const sessions = []
const chatsOf = {}
const messages = {}
const hooks = {}
const blocked = new Set()

function create(name) {
  const s = { id: `00000000-0000-4000-8000-00000000000${sessions.length}`, name, status: 'ready' }
  sessions.push(s)
  const g = '120363000000000000@g.us'
  const c = '491701234567@c.us'
  chatsOf[s.id] = [chat(c, `Sam (${name})`, { unreadCount: 2 }), chat(g, 'Hiking group', { timestamp: now - 90000, unreadCount: 3, lastMessage: 'The path along the river is open again, so we can start there' }),
    chat('7777@lid', '', { phone: '491709999999', timestamp: now - 400000 }), chat('5555@lid', 'Kim', { timestamp: now - 300000, unreadCount: 0 }), chat('491701234599@c.us', '', { timestamp: now - 500000, lastMessage: 'Old' }), chat('status@broadcast', 'x', { kind: 'status', unreadCount: 9 })]
  messages[s.id] = [
    ...Array.from({ length: 120 }, (_, i) => msg(c, i, `Message ${i + 1}`, i % 3 ? {} : { direction: 'outgoing', status: 'read' })),
    msg(c, 130, 'A longer text that wraps over several lines, with <b>markup</b> that must stay plain text and a link https://example.com/with/a/very/long/path/that/has/no/spaces/at/all', { timestamp: now - 900 }),
    msg(c, 131, '', { type: 'image', mediaPath: 'x', mediaMimetype: 'image/png', timestamp: now - 700 }),
    msg(c, 132, '', { type: 'poll', timestamp: now - 600 }),
    msg(g, 140, 'The path along the river is open again', { chatName: 'Robin' }), msg(g, 141, 'Great, nine o’clock?', { direction: 'outgoing', status: 'sent' }),
  ]
  hooks[s.id] = []
  return s
}

createServer(async (req, res) => {
  let body = ''
  for await (const c of req) body += c
  body = body ? JSON.parse(body) : null
  const send = (status, data) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(data)) }
  const u = new URL(req.url, 'http://x')
  if (u.pathname === '/api/health/ready') return send(200, {})
  const key = req.headers['x-api-key']
  if (!keys.has(key)) return send(401, {})
  const scope = keys.get(key)
  if (u.pathname === '/mcp') {
    if (body.method === 'tools/list') return send(200, { result: { tools: [{ name: 'MessageSearch', annotations: { readOnlyHint: true } }, { name: 'MessageSendText' }] } })
    return send(200, { id: body.id, result: { scope } })
  }
  if (u.pathname === '/api/auth/api-keys') {
    if (req.method === 'GET') return send(200, [])
    const apiKey = `k${keys.size}`
    keys.set(apiKey, body.allowedSessions)
    return send(201, { apiKey })
  }
  if (u.pathname === '/api/sessions') return send(200, req.method === 'POST' ? create(body.name) : sessions)
  if (u.pathname === '/api/search') {
    const id = u.searchParams.get('sessionId')
    if (scope && !scope.includes(id)) return send(403, {})
    return send(200, { hits: messages[id].filter(m => m.body.toLowerCase().includes(u.searchParams.get('q').toLowerCase())) })
  }
  const [, id, rest] = /^\/api\/sessions\/([^/]+)\/?(.*)$/.exec(u.pathname) ?? []
  if (scope && !scope.includes(id)) return send(403, {})
  if (rest === '') return send(200, sessions.find(s => s.id === id))
  if (rest === 'webhooks') { if (req.method === 'POST') hooks[id].push(body); return send(200, req.method === 'POST' ? {} : []) }
  if (rest === 'chats') return send(200, chatsOf[id])
  if (rest === 'chats/read') { chatsOf[id].find(c => c.id === body.chatId).unreadCount = 0; return send(200, {}) }
  if (rest === 'messages') {
    const list = messages[id].filter(m => !u.searchParams.get('chatId') || m.chatId === u.searchParams.get('chatId')).sort((a, b) => b.timestamp - a.timestamp)
    const o = Number(u.searchParams.get('offset'))
    return send(200, { total: list.length, messages: list.slice(o, o + 50) })
  }
  const change = /^chats\/(pin|archive|mute|unread)$/.exec(rest)?.[1]
  if (change) {
    const c = chatsOf[id].find(c => c.id === body.chatId)
    if (!c) return send(200, { success: false })
    if (change === 'pin') c.pinned = body.pin
    if (change === 'archive') c.archived = body.archive
    if (change === 'mute') c.muted = body.muteUntil > Date.now()
    if (change === 'unread') c.unreadCount = 1
    return send(200, { success: true })
  }
  if (/^contacts\/[^/]+\/phone$/.test(rest)) return send(200, { phone: rest.includes('5555') ? '491701234599' : null })
  if (rest.startsWith('contacts/check/')) return send(200, { number: rest.slice(15), exists: rest.endsWith('5'), whatsappId: rest.endsWith('5') ? `${rest.slice(15)}@c.us` : null })
  if (/^contacts\/[^/]+\/block$/.test(rest)) { blocked[req.method === 'POST' ? 'add' : 'delete'](id); return send(200, { success: true }) }
  if (rest === 'messages/edit') {
    const m = messages[id].find(m => m.waMessageId === body.messageId && m.direction === 'outgoing')
    if (!m) return send(403, {})
    m.body = body.body
    m.metadata = { ...m.metadata, edited: true }
    return send(200, {})
  }
  const extra = /^messages\/send-(location|contact|poll)$/.exec(rest)?.[1]
  if (extra) {
    const m = msg(body.chatId, messages[id].length + 700, body.name ?? '', { type: extra, direction: 'outgoing', status: 'sent', timestamp: Math.floor(Date.now() / 1000), metadata: extra === 'poll' ? { poll: body } : null })
    messages[id].push(m)
    console.log(`SENT ${extra.toUpperCase()} ${JSON.stringify(body)}`)
    if (extra === 'poll') for (const h of hooks[id]) await fetch(h.url, { method: 'POST', headers: h.headers, body: JSON.stringify({ event: 'poll.vote', idempotencyKey: String(Math.random()), data: { pollMessageId: m.waMessageId, voterId: body.chatId, selectedOptions: [body.options[0]] } }) })
    return send(201, { messageId: m.waMessageId })
  }
  if (rest === 'messages/delete') {
    const i = messages[id].findIndex(m => m.waMessageId === body.messageId && m.chatId === body.chatId)
    if (i < 0) return send(404, {})
    messages[id].splice(i, 1)
    console.log(`DELETED ${body.messageId} ${body.forEveryone}`)
    return send(200, { success: true })
  }
  if (rest === 'messages/forward') {
    const m = messages[id].find(m => m.waMessageId === body.messageId && m.chatId === body.fromChatId)
    if (!m) return send(404, {})
    messages[id].push({ ...m, waMessageId: `F${messages[id].length}`, chatId: body.toChatId, direction: 'outgoing', timestamp: Math.floor(Date.now() / 1000) })
    return send(201, {})
  }
  if (rest.startsWith('groups/')) return send(200, { id: decodeURIComponent(rest.slice(7)), name: 'Hiking group', description: 'Every second Saturday', owner: 'x', participants: [{ id: '491701234567@c.us', number: '491701234567', name: 'Sam', isAdmin: true, isSuperAdmin: false }, { id: '491701234568@c.us', number: '491701234568', isAdmin: false, isSuperAdmin: false }] })
  if (/^contacts\/[^/]+$/.test(rest)) return send(200, { id: decodeURIComponent(rest.slice(9)), name: 'Sam', pushName: 'Sammy', number: '491701234567', isMyContact: true, isBlocked: blocked.has(id), profilePicUrl: 'https://example.com/private' })
  if (rest === 'media/convert/voice') return send(200, { base64: 'T2dn' + body.base64, mimetype: 'audio/ogg; codecs=opus', bytes: 9 })
  if (rest === 'messages/send-audio') {
    messages[id].push(msg(body.chatId, messages[id].length + 500, '', { type: 'voice', direction: 'outgoing', status: 'sent', timestamp: Math.floor(Date.now() / 1000) }))
    console.log(`SENT VOICE ${body.mimetype} ${body.ptt} ${body.base64.slice(0, 4)}`)
    return send(201, {})
  }
  if (rest === 'messages/react') {
    const m = messages[id].find(m => m.waMessageId === body.messageId && m.chatId === body.chatId)
    if (!m) return send(404, {})
    m.metadata = { ...m.metadata, reactions: { ...m.metadata?.reactions, me: body.emoji } }
    return send(200, {})
  }
  if (['messages/send-image', 'messages/send-document'].includes(rest)) {
    const image = rest.endsWith('image')
    messages[id].push(msg(body.chatId, messages[id].length + 500, body.caption ?? '', { type: image ? 'image' : 'document', mediaPath: 'x', mediaMimetype: body.mimetype, direction: 'outgoing', status: 'sent', timestamp: Math.floor(Date.now() / 1000), metadata: { media: { filename: body.filename } } }))
    console.log(`SENT ${image ? 'IMAGE' : 'FILE'} ${body.mimetype} ${body.base64.length} ${body.caption ?? ''}`)
    return send(201, {})
  }
  if (rest === 'messages/send-text') {
    messages[id].push(msg(body.chatId, messages[id].length + 500, body.text, { direction: 'outgoing', status: 'sent', timestamp: Math.floor(Date.now() / 1000), metadata: body.quotedMessageId ? { quotedMessage: { id: body.quotedMessageId, body: messages[id].find(m => m.waMessageId === body.quotedMessageId)?.body ?? '' } } : undefined }))
    console.log(`SENT ${sessions.find(s => s.id === id).name} ${body.chatId} ${body.text}`)
    // The recipient answers, so that events and counters can be tested.
    chatsOf[id][0].unreadCount++
    for (const h of hooks[id]) {
      await fetch(h.url, { method: 'POST', headers: h.headers, body: JSON.stringify({ event: 'message.received', idempotencyKey: String(Math.random()), data: { id: 'x', from: body.chatId, chatId: body.chatId, location: { latitude: 1.5, longitude: 2.5, description: 'Station' }, body: 'Answer', type: 'text' } }) })
    }
    return send(201, {})
  }
  if (rest.endsWith('/profile-picture')) {
    const chat = decodeURIComponent(rest.split('/')[1])
    console.log('PICTURE LOOKUP')
    return send(200, { url: chat.startsWith('4917') ? 'http://127.0.0.1:2786/p.png' : chat.startsWith('7777') ? 'http://127.0.0.1:2785/other-origin' : null })
  }
  if (rest.endsWith('/media')) { res.writeHead(200, { 'Content-Type': 'image/png' }); return res.end(picture) }
  if (['logout', 'stop', 'start'].includes(rest)) { sessions.find(s => s.id === id).status = rest === 'start' ? 'ready' : 'disconnected'; return send(200, {}) }
  return send(404, {})
}).listen(2785, '127.0.0.1')
