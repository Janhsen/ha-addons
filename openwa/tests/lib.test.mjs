import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { allowedTools, chatAllowed, chatId, clientKey, gatewayEnv, discovery, mergeChats, messageEvent, parseCommand, pictureAllowed, readOptions, refuse, requestUser, rpcAnswer, sameSecret, slug, viewMessage, visibleAccounts, addState, placeOf,
} from '../bridge/lib.mjs'

test('chat ids', () => {
  assert.equal(chatId('+49 170 123-4567'), '491701234567@c.us')
  assert.equal(chatId('120363000000000000@g.us'), '120363000000000000@g.us')
  for (const bad of ['', '*', '0170 1234567', 'x@evil', 'status@broadcast', null]) assert.throws(() => chatId(bad))
})

test('defaults are safe', () => {
  const o = readOptions({})
  assert.deepEqual(o.accounts, ['default'])
  assert.equal(o.allowSend, false)
  assert.deepEqual(clientKey(o, ['s']).allowedSessions, ['s'])
  assert.equal(gatewayEnv({}, o, 'k').MCP_READONLY, 'true')
  assert.throws(() => readOptions({ mcp_token: 'short' }))
})

test('allowed chats are part of the key', () => {
  const k = clientKey(readOptions({ allow_send: true, allowed_chats: ['+491701234567'] }), ['s'])
  assert.deepEqual(k.allowedChats, ['491701234567@c.us'])
})

test('supervisor token never reaches the gateway', () => {
  const env = gatewayEnv({ SUPERVISOR_TOKEN: 'x', HASSIO_TOKEN: 'y', PATH: '/bin' }, readOptions({}), 'k')
  assert.equal(env.SUPERVISOR_TOKEN, undefined)
  assert.equal(env.HASSIO_TOKEN, undefined)
  assert.equal(env.PATH, '/bin')
})

test('commands', () => {
  assert.deepEqual(parseCommand('{"to":"+491701234567","message":"Hi"}', ['a']), { account: 'a', chatId: '491701234567@c.us', text: 'Hi', image: null })
  assert.equal(parseCommand('{"to":"+491701234567","image":"camera.example"}', ['a']).image, 'camera.example')
  assert.throws(() => parseCommand('{"to":"+491701234567","image":"light.x"}', ['a']))
  for (const bad of ['x', '1', '{"to":"+491701234567"}', '{"to":"+491701234567","message":"a","account":"b"}']) assert.throws(() => parseCommand(bad, ['a']))
})

test('message event and secrets', () => {
  const e = messageEvent('a', { id: '1', from: 'g@g.us', chatId: 'g@g.us', author: 'p@c.us', body: 'Hi', isGroup: true, contact: { pushName: 'Alex' } })
  assert.equal(e.sender, 'p@c.us')
  assert.equal(e.sender_name, 'Alex')
  assert.equal(sameSecret('a', 'a'), true)
  assert.equal(sameSecret('a', 'ab'), false)
})

test('only reading and, if switched on, sending', () => {
  const list = [{ name: 'MessageList', annotations: { readOnlyHint: true } }, { name: 'MessageSendText' }, { name: 'GroupCreate' }, { name: 'MessageDelete' }]
  assert.deepEqual([...allowedTools(list, false)], ['MessageList'])
  const on = allowedTools(list, true)
  assert.deepEqual([...on], ['MessageList', 'MessageSendText'])
  assert.equal(refuse({ method: 'tools/call', params: { name: 'MessageSendText' } }, on), null)
  assert.ok(refuse({ method: 'tools/call', params: { name: 'GroupCreate' } }, on))
  assert.ok(refuse([], on))
  assert.equal(rpcAnswer('event: message\ndata: {"a":1}\n').a, 1)
})

test('users see only their accounts', () => {
  const user = (id, name, admin) => requestUser({ 'x-remote-user-id': id, 'x-remote-user-display-name': name, 'x-remote-user-groups': admin ? 'system-admin' : 'system-users' })
  const open = readOptions({ accounts: ['Alex', 'Robin'] })
  assert.deepEqual(visibleAccounts(open, user('1', 'Sam', true)), ['Alex', 'Robin'])
  assert.deepEqual(visibleAccounts(open, user('1', 'Alex', false)), [])
  assert.deepEqual(visibleAccounts(open, requestUser({})), [])
  const o = readOptions({ accounts: ['Alex', 'Robin'], access: [{ user: 'ALEX', account: 'Alex' }, { user: 'id-2', account: 'Robin' }, { user: 'id-2', account: 'Alex' }] })
  assert.deepEqual(visibleAccounts(o, user('1', 'Alex', false)), ['Alex'])
  assert.deepEqual(visibleAccounts(o, user('id-2', 'x', false)), ['Alex', 'Robin'])
  assert.deepEqual(visibleAccounts(o, user('3', 'Sam', true)), [])
  assert.throws(() => readOptions({ accounts: ['Alex'], access: [{ user: 'a', account: 'Robin' }] }))
})

test('MQTT discovery', () => {
  const o = readOptions({ accounts: ['Alex'], notify_targets: [{ name: 'Team Chat', to: '+491701234567' }] })
  const d = discovery('Alex', o.notifyTargets, true)
  assert.equal(Object.keys(d.cmps).length, 3)
  assert.deepEqual(Object.keys(discovery('Alex', o.notifyTargets, false).cmps), ['connected', 'unread'])
  assert.deepEqual(discovery('Alex', [], true, [['notify_old', 'notify']]).cmps.notify_old, { p: 'notify' })
  assert.notEqual(slug('Alex'), slug('alex'))
  assert.match(slug('Größe #1/+'), /^[a-z0-9_]+$/)
  assert.throws(() => readOptions({ notify_targets: [{ name: 'x', to: '*' }] }))
})

test('every icon of the page exists', () => {
  const read = f => readFileSync(new URL(`../bridge/${f}`, import.meta.url), 'utf8')
  const page = read('page.js'), all = page + read('panels.js')
  const names = new Set([...page.slice(page.indexOf('const ICONS'), page.indexOf('const icon =')).matchAll(/(\w+): '</g)].map(m => m[1]))
  const used = [...all.matchAll(/icon\(([^()]*)\)/g)].flatMap(m => [...m[1].matchAll(/'(\w+)'/g)].map(x => x[1]))
  const menus = [...all.matchAll(/, '(\w+)', (?:async )?\(?\w*\)? ?=>/g)].map(m => m[1])
  const tiles = [...all.matchAll(/tile\(T\.\w+, '(\w+)', '(\w+)'/g)]
  const colours = tiles.map(m => m[2])
  menus.push(...tiles.map(m => m[1]))
  assert.ok(used.length > 5 && menus.length > 5)
  for (const n of [...used, ...menus]) assert.ok(names.has(n) || ['pause', 'click', ...colours].includes(n), n)
})

test('last writer and shared locations', () => {
  const m = (chatId, timestamp, x) => ({ chatId, timestamp, body: '', ...x })
  const list = addState([{ id: 'a@c.us', aliases: ['a@lid'], timestamp: 10 }, { id: 'g@g.us', isGroup: true, timestamp: 5 }, { id: 'b@c.us', timestamp: 99 }],
    [m('a@c.us', 3), m('a@lid', 10, { direction: 'outgoing', status: 'read' }), m('g@g.us', 5, { chatName: 'Robin' }), m('b@c.us', 50)])
  assert.deepEqual(list.map(c => c.last), [{ out: true, status: 'read', author: null }, { out: false, status: null, author: 'Robin' }, undefined])
  assert.deepEqual(placeOf({ timestamp: 1, location: { latitude: 1, longitude: 2, address: 'Station' } }), { lat: 1, lon: 2, name: 'Station', time: 1 })
  for (const l of [undefined, {}, { latitude: '1', longitude: 2 }, { latitude: 91, longitude: 2 }]) assert.equal(placeOf({ location: l }), null)
})

test('messages and allowed chats', () => {
  const m = viewMessage({ id: 'r', waMessageId: 'w', body: 'Hi', type: 'text', direction: 'outgoing', timestamp: 5 })
  assert.equal(m.id, 'w')
  assert.equal(m.out, true)
  const o = readOptions({ allowed_chats: ['+491701234567'] })
  assert.ok(chatAllowed(o, { id: '1@lid', phone: '491701234567' }))
  assert.ok(!chatAllowed(o, { id: '1@lid' }))
})

test('profile pictures only from WhatsApp', () => {
  assert.ok(pictureAllowed('https://pps.whatsapp.net/v/x.jpg?a=1'))
  for (const u of ['http://pps.whatsapp.net/x', 'https://whatsapp.net.example.com/x', 'https://evilwhatsapp.net/x', 'http://127.0.0.1/x', 'x', null]) assert.ok(!pictureAllowed(u), u)
})

test('one person with two ids is one chat', () => {
  const a = { id: '491701234567@c.us', name: '', timestamp: 5, unreadCount: 1, pinned: true, archived: true, lastMessage: 'old' }
  const b = { id: '99@lid', phone: '+491701234567', name: 'Sam', timestamp: 9, unreadCount: 2, archived: false, lastMessage: 'new' }
  for (const list of [[a, b], [b, a]]) {
    const [c, ...rest] = mergeChats(list)
    assert.equal(rest.length, 0)
    assert.deepEqual([c.id, c.name, c.timestamp, c.unreadCount, c.pinned, c.archived, c.lastMessage], ['491701234567@c.us', 'Sam', 9, 2, true, false, 'new'])
  }
  // Without a known number, or in a group, nothing is merged; equal names mean nothing.
  assert.equal(mergeChats([{ id: '1@lid', name: 'Sam' }, { id: '2@lid', name: 'Sam' }, { id: '3@g.us', isGroup: true, name: 'Sam' }]).length, 3)
  assert.equal(a.timestamp, 5)
})
