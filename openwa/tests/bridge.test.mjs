// Runs the bridge against the simulated gateway. Needs an MQTT broker without a login on 127.0.0.1:1883.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { slug } from '../bridge/lib.mjs'

const mqtt = createRequire(new URL('../bridge/main.mjs', import.meta.url))('mqtt')
const path = f => fileURLToPath(new URL(f, import.meta.url))
const B = 'http://127.0.0.1:8099'
const dir = mkdtempSync(join(tmpdir(), 'openwa-'))
const topics = new Map()
const events = []
let bridge, core, broker, out = ''

const as = (name, groups = 'system-users') => ({ 'X-Remote-User-Id': `id-${name}`, 'X-Remote-User-Display-Name': name, 'X-Remote-User-Groups': groups })
const get = (p, user) => fetch(`${B}/${p}`, { headers: user })
const post = (p, user, body) => fetch(`${B}/${p}`, { method: 'POST', headers: { ...user, 'X-Requested-With': 'openwa-page', 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
const until = async (check, what) => {
  for (let i = 0; i < 100; i++) { if (await check()) return; await new Promise(r => setTimeout(r, 100)) }
  assert.fail(`${what}\n${out}`)
}
const C = '491701234567@c.us'

before(async () => {
  writeFileSync(join(dir, 'options.json'), JSON.stringify({
    accounts: ['Alex', 'Robin'], allow_send: true, allowed_chats: [], message_events: true,
    access: [{ user: 'alex', account: 'Alex' }, { user: 'robin', account: 'Robin' }, { user: 'both', account: 'Alex' }, { user: 'both', account: 'Robin' }],
    notify_targets: [{ name: 'Sam', to: '+491701234567', account: 'Robin' }],
  }))
  core = createServer(async (req, res) => {
    let b = ''
    for await (const c of req) b += c
    if (req.url === '/mqtt') return res.end(JSON.stringify({ data: { host: '127.0.0.1', port: 1883, ssl: false } }))
    if (req.url === '/camera_proxy/camera.example' && req.headers.authorization === 'Bearer secret-token') { res.setHeader('Content-Type', 'image/jpeg'); return res.end('picture') }
    if (req.url.includes('_proxy/')) { res.statusCode = 404; return res.end() }
    events.push([req.url, JSON.parse(b)])
    res.end('{}')
  }).listen(9123, '127.0.0.1')
  broker = await mqtt.connectAsync('mqtt://127.0.0.1:1883')
  broker.on('message', (t, p) => topics.set(t, String(p)))
  await broker.subscribeAsync(['homeassistant/#', 'openwa/#'])
  bridge = spawn(process.execPath, [path('../bridge/main.mjs')], {
    env: {
      ...process.env, NO_PROXY: '*', SUPERVISOR_TOKEN: 'secret-token', BRIDGE_DATA: dir, BRIDGE_GATEWAY_CMD: path('./fake-gateway.mjs'),
      BRIDGE_PICTURE_ORIGIN: 'http://127.0.0.1:2786', BRIDGE_CORE_API: 'http://127.0.0.1:9123', BRIDGE_SERVICES_API: 'http://127.0.0.1:9123/mqtt',
    },
  })
  for (const s of [bridge.stdout, bridge.stderr]) s.on('data', d => { out += d })
  await until(async () => (await get('status', as('both')).then(r => r.json()).catch(() => ({}))).ready, 'bridge not ready')
})
after(async () => { bridge.kill(); core.close(); await broker.endAsync() })

test('every user gets only their own account', async () => {
  const names = async u => (await (await get('status', u)).json()).accounts.map(a => a.name)
  assert.deepEqual(await names(as('Alex')), ['Alex'])
  assert.deepEqual(await names(as('Robin')), ['Robin'])
  assert.deepEqual(await names(as('Both')), ['Alex', 'Robin'])
  assert.deepEqual(await names(as('Admin', 'system-admin')), [])
  for (const action of ['chats', `messages?chat=${C}`, 'search?q=message', `media?chat=${C}&id=W131`, `picture?chat=${C}`]) {
    assert.equal((await get(`accounts/Alex/${action}`, as('Alex'))).status, 200, action)
    assert.equal((await get(`accounts/Alex/${action}`, as('Robin'))).status, 404, action)
    assert.equal((await get(`accounts/Alex/${action}`, as('Nobody'))).status, 403, action)
  }
  assert.equal((await post('accounts/Alex/send', as('Robin'), { chat: C, text: 'x' })).status, 404)
  const mcp = async u => (await (await post('mcp', u, { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'MessageSearch' } })).json()).result.scope
  assert.equal((await mcp(as('Alex'))).length, 1)
  assert.notDeepEqual(await mcp(as('Alex')), await mcp(as('Robin')))
  assert.equal((await mcp(as('Both'))).length, 2)
})

test('page requests', async () => {
  const list = await (await get('accounts/Alex/chats', as('Alex'))).json()
  assert.equal(list.length, 4) // no status broadcast, and one person with two ids only once
  const twin = list.filter(c => c.id === '491701234599@c.us' || c.id === '5555@lid')
  assert.deepEqual(twin.map(c => [c.id, c.name, c.lastMessage, c.aliases]), [['491701234599@c.us', 'Kim', 'See you later', ['5555@lid', '491701234599@c.us']]])
  const m = await (await get(`accounts/Alex/messages?chat=${C}`, as('Alex'))).json()
  assert.equal(m.messages.length, 50)
  assert.equal(m.total, 123)
  const media = await get(`accounts/Alex/media?chat=${C}&id=W131`, as('Alex'))
  assert.equal(media.headers.get('content-type'), 'image/png')
  assert.equal((await get('accounts/Alex/messages?chat=../../x', as('Alex'))).status, 400)
  assert.equal((await fetch(`${B}/accounts/Alex/send`, { method: 'POST', headers: as('Alex'), body: '{}' })).status, 403)
  assert.equal((await post('accounts/Alex/send', as('Alex'), { chat: C, text: ' ' })).status, 400)
})

test('profile pictures', async () => {
  const pic = chat => get(`accounts/Alex/picture?chat=${chat}`, as('Alex'))
  const lookups = () => out.split('PICTURE LOOKUP').length
  const before = lookups()
  const r = await pic(C)
  assert.equal(r.headers.get('content-type'), 'image/png')
  assert.match(r.headers.get('cache-control'), /^private/)
  assert.equal(lookups(), before) // answered from memory
  assert.equal((await pic('120363000000000000@g.us')).status, 204) // no picture
  assert.equal((await pic('7777@lid')).status, 204) // address outside WhatsApp
})

test('entities, notify and events', async () => {
  const t = slug('Robin')
  await until(() => topics.get(`openwa/${t}/unread`) === '5', 'unread messages')
  assert.equal(topics.get(`openwa/${t}/connected`), 'ON')
  assert.equal(topics.get('openwa/bridge/status'), 'online')
  const config = JSON.parse(topics.get(`homeassistant/device/openwa_${t}/config`))
  assert.ok(!JSON.parse(topics.get(`homeassistant/device/openwa_${slug('Alex')}/config`)).cmps.notify_sam)
  const topic = Object.values(config.cmps).find(c => c.p === 'notify').command_topic
  await broker.publishAsync(topic, 'Washing done', { qos: 1 })
  await until(() => out.includes(`SENT Robin ${C} Washing done`), 'notify message')
  await until(() => events.some(([u, e]) => u === '/events/openwa_message' && e.account === 'Robin' && e.text === 'Answer'), 'event')
  await until(() => topics.get(`openwa/${t}/unread`) === '6', 'new unread message')
})

test('files, replies and reactions', async () => {
  const a = as('Alex')
  const send = body => post('accounts/Alex/send', a, { chat: C, ...body }).then(r => r.status)
  const png = { name: '../x.png', type: 'image/png', data: 'AAAA' }
  assert.equal(await send({ file: png, text: 'Look' }), 200)
  await until(() => out.includes('SENT IMAGE image/png 4 Look'), 'picture')
  assert.equal(await send({ file: { name: 'x.html', type: 'text/html', data: 'AAAA' } }), 200)
  await until(() => out.includes('SENT FILE text/html 4'), 'document')
  for (const bad of [{ data: '' }, { ...png, data: '<b>' }, { ...png, type: 'x' }]) assert.equal(await send({ file: bad }), 400)
  assert.equal(await send({ file: { ...png, data: 'A'.repeat(14_000_000) } }), 413)
  assert.equal(await send({ text: 'Quoted answer', quote: 'W119' }), 200)
  assert.equal(await send({ text: 'x', quote: '../../x' }), 400)
  const react = (id, emoji, user = a) => post('accounts/Alex/react', user, { chat: C, id, emoji }).then(r => r.status)
  assert.equal(await react('W119', '👍'), 200)
  assert.equal(await react('W119', 'text'), 400)
  assert.equal(await react('W119', '👍', as('Robin')), 404)
  const { messages } = await (await get(`accounts/Alex/messages?chat=${C}`, a)).json()
  assert.equal(messages.find(m => m.text === 'Quoted answer').quote, 'Message 120')
  assert.deepEqual(messages.find(m => m.id === 'W119').reactions, ['👍'])
})

test('voice messages, chat changes, info and templates', async () => {
  const a = as('Alex')
  assert.equal((await post('accounts/Alex/send', a, { chat: C, file: { name: 'voice', type: 'audio/webm', data: 'AAAA', voice: true } })).status, 200)
  await until(() => out.includes('SENT VOICE audio/ogg; codecs=opus true T2dn'), 'voice message')
  const chat = async () => (await (await get('accounts/Alex/chats', a)).json()).find(c => c.id === C)
  for (const [action, key] of [['pin', 'pinned'], ['archive', 'archived'], ['mute', 'muted']]) {
    for (const on of [true, false]) {
      assert.equal((await post(`accounts/Alex/${action}`, a, { chat: C, on })).status, 200)
      assert.equal((await chat())[key], on, action)
    }
  }
  assert.equal((await post('accounts/Alex/unread', a, { chat: C })).status, 200)
  assert.equal((await chat()).unreadCount, 1)
  assert.equal((await post('accounts/Alex/pin', a, { chat: '491700000000@c.us', on: true })).status, 409)
  const info = async id => (await get(`accounts/Alex/info?chat=${id}`, a)).json()
  assert.deepEqual(await info(C), { phone: '491701234567', push: 'Sammy', saved: true, blocked: false })
  assert.equal((await info('120363000000000000@g.us')).members.length, 2)
  const list = [{ name: 'Late', text: 'I am late' }]
  assert.equal((await post('accounts/Alex/templates', a, { templates: [...list, { name: 'empty', text: ' ' }] })).status, 200)
  assert.deepEqual(await (await get('accounts/Alex/templates', a)).json(), list)
  assert.deepEqual(await (await get('accounts/Robin/templates', as('Robin'))).json(), [])
  assert.equal((await post('accounts/Alex/templates', a, { templates: 'x' })).status, 400)
  for (const p of ['pin', 'archive', 'mute', 'unread', 'templates']) assert.equal((await post(`accounts/Alex/${p}`, as('Robin'), { chat: C, on: true, templates: [] })).status, 404)
  assert.equal((await get(`accounts/Alex/info?chat=${C}`, as('Robin'))).status, 404)
  assert.equal((await post('accounts/Alex/constructor', a, { chat: C })).status, 404)
})

test('new chat, forward, edit and block', async () => {
  const a = as('Alex')
  const check = async n => (await get(`accounts/Alex/check?number=${encodeURIComponent(n)}`, a))
  assert.deepEqual(await (await check('+49 170 1111115')).json(), { chat: '491701111115@c.us' })
  assert.deepEqual(await (await check('+491701111110')).json(), { chat: null })
  assert.notEqual((await check('../../sessions')).status, 200)
  const G = '120363000000000000@g.us'
  const p = (action, body) => post(`accounts/Alex/${action}`, a, { chat: C, ...body }).then(r => r.status)
  const list = async chat => (await (await get(`accounts/Alex/messages?chat=${chat}`, a)).json()).messages
  assert.equal(await p('forward', { id: 'W119', to: G }), 200)
  assert.ok((await list(G)).some(m => m.text === 'Message 120' && m.out))
  assert.equal(await p('forward', { id: 'W119', to: 'status@broadcast' }), 400)
  const own = (await list(C)).find(m => m.out && m.text)
  assert.equal(await p('edit', { id: own.id, text: 'Corrected' }), 200)
  assert.deepEqual((await list(C)).filter(m => m.id === own.id).map(m => [m.text, m.edited]), [['Corrected', true]])
  assert.equal(await p('edit', { id: own.id, text: ' ' }), 400)
  assert.notEqual(await p('edit', { id: 'W119', text: 'x' }), 200) // not sent by this account
  const isBlocked = async () => (await (await get(`accounts/Alex/info?chat=${C}`, a)).json()).blocked
  for (const on of [true, false]) { assert.equal(await p('block', { on }), 200); assert.equal(await isBlocked(), on) }
  assert.equal(await p('block', { chat: G, on: true }), 400)
  for (const x of ['forward', 'edit', 'block']) assert.equal((await post(`accounts/Alex/${x}`, as('Robin'), { chat: C, id: 'W119' })).status, 404)
})

test('calls', async () => {
  const a = as('Alex')
  const ring = (event, data) => fetch('http://127.0.0.1:2785/test/call', { method: 'POST', body: JSON.stringify({ account: 'Alex', event, data: { callId: 'CALL1', from: C, isVideo: true, isGroup: false, ...data } }) })
  const log = async () => (await get('accounts/Alex/calls', a)).json()
  const now = async u => (await (await get('status', u)).json()).accounts.map(x => x.call?.id ?? null)
  assert.deepEqual(await log(), [])
  assert.equal((await post('accounts/Alex/rejectcall', a)).status, 409)
  await ring('call.received')
  await until(() => topics.get(`openwa/${slug('Alex')}/call`) === 'ON', 'entity')
  assert.deepEqual(await now(as('Both')), ['CALL1', null])
  await until(() => events.some(([u, e]) => u === '/events/openwa_call' && e.state === 'ringing' && e.phone === '491701234567' && e.is_video && e.name), 'event')
  assert.equal((await post('accounts/Alex/rejectcall', as('Robin'))).status, 404)
  assert.equal((await get('accounts/Alex/calls', as('Robin'))).status, 404)
  assert.equal((await post('accounts/Alex/rejectcall', a)).status, 200)
  assert.equal((await log())[0].state, 'rejected')
  assert.deepEqual(await now(a), [null])
  await ring('call.rejected')
  await ring('call.received', { callId: 'CALL2' })
  await until(async () => (await now(a))[0] === 'CALL2', 'second call')
  bridge.stdin.write('{"reject_call":true}\n')
  await until(() => out.includes('REJECTED calls/CALL2/reject'), 'reject from an automation')
  await until(() => topics.get(`openwa/${slug('Alex')}/call`) === 'OFF', 'entity off')
  assert.equal((await log()).length, 2)
  assert.deepEqual(await (await post('accounts/Alex/calllink', a, { type: 'video' })).json(), { link: 'https://call.example.com/video/abc' })
  assert.equal((await post('accounts/Alex/calllink', a, { type: 'x' })).status, 400)
})

test('delete a message', async () => {
  const p = (user, body) => post('accounts/Alex/delete', user, { chat: C, ...body }).then(r => r.status)
  assert.equal(await p(as('Alex'), { id: 'W118', everyone: false }), 200)
  await until(() => out.includes('DELETED W118 false'), 'deleted')
  assert.equal(await p(as('Alex'), { id: '../x' }), 400)
  assert.equal(await p(as('Robin'), { id: 'W117' }), 404)
})

test('camera picture from an automation', async () => {
  bridge.stdin.write('{"to":"+491701234567","image":"camera.example","message":"Door"}\n')
  await until(() => out.includes('SENT IMAGE image/jpeg 12 Door'), 'camera picture')
  const failed = () => events.filter(([u]) => u === '/events/openwa_send_failed').length
  bridge.stdin.write('{"to":"+491701234567","image":"camera.missing"}\n')
  await until(() => failed() === 1, 'missing camera')
  bridge.stdin.write('{"to":"+491701234567","image":"../config"}\n')
  await until(() => failed() === 2, 'invalid entity')
})

test('command through stdin, nothing private in the log', async () => {
  bridge.stdin.write('{"to":"+491701234567","message":"From automation"}\n')
  await until(() => out.includes(`SENT Alex ${C} From automation`), 'stdin message')
  const own = out.split('\n').filter(l => l.includes('bridge:')).join('\n')
  for (const secret of ['secret-token', '491701234567', 'Washing', 'automation']) assert.ok(!own.includes(secret), secret)
})
