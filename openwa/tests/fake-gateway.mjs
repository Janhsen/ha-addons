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

function create(name) {
  const s = { id: `00000000-0000-4000-8000-00000000000${sessions.length}`, name, status: 'ready' }
  sessions.push(s)
  const g = '120363000000000000@g.us'
  const c = '491701234567@c.us'
  chatsOf[s.id] = [chat(c, `Sam (${name})`, { unreadCount: 2 }), chat(g, 'Hiking group', { timestamp: now - 90000, unreadCount: 3, lastMessage: 'The path along the river is open again, so we can start there' }),
    chat('7777@lid', '', { phone: '491709999999', timestamp: now - 400000 }), chat('status@broadcast', 'x', { kind: 'status', unreadCount: 9 })]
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
    const list = messages[id].filter(m => m.chatId === u.searchParams.get('chatId')).sort((a, b) => b.timestamp - a.timestamp)
    const o = Number(u.searchParams.get('offset'))
    return send(200, { total: list.length, messages: list.slice(o, o + 50) })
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
      await fetch(h.url, { method: 'POST', headers: h.headers, body: JSON.stringify({ event: 'message.received', idempotencyKey: String(Math.random()), data: { id: 'x', from: body.chatId, chatId: body.chatId, body: 'Answer', type: 'text' } }) })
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
