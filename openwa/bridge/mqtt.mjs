// Entities through MQTT discovery: connection, unread messages and one notify entity per configured recipient.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import mqtt from 'mqtt'
import { discovery, slug } from './lib.mjs'

const SERVICES = process.env.BRIDGE_SERVICES_API ?? 'http://supervisor/services/mqtt'
const STATUS = 'openwa/bridge/status'
const POLL_MS = 60_000

export async function startMqtt({ options, log, dataDir, token, status, send }) {
  const r = await fetch(SERVICES, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(10_000) })
  if (!r.ok) { log('INFO', 'no MQTT broker in Home Assistant, so no entities'); return null }
  const b = (await r.json()).data
  const client = mqtt.connect({
    protocol: b.ssl ? 'mqtts' : 'mqtt', host: b.host, port: b.port, username: b.username, password: b.password,
    clientId: `openwa-app-${process.pid}-${Date.now().toString(36)}`, reconnectPeriod: 10_000,
    will: { topic: STATUS, payload: 'offline', retain: true, qos: 1 },
  })
  const publish = (topic, payload, retain = true) => client.publish(topic, payload, { retain, qos: 1 })
  const config = account => `homeassistant/device/openwa_${account}/config`

  // Remembers what was announced, so that removed accounts and recipients disappear from Home Assistant.
  const file = `${dataDir}/.bridge-mqtt.json`
  let before = {}
  try { if (existsSync(file)) before = JSON.parse(readFileSync(file, 'utf8')) } catch { /* start fresh */ }
  const targets = new Map()
  const last = new Map()

  function announce() {
    const now = {}
    for (const account of options.accounts) {
      const a = slug(account)
      const removed = Object.entries(before[a] ?? {})
      const clean = discovery(account, options.notifyTargets, options.allowSend)
      if (removed.some(([k]) => !clean.cmps[k])) {
        publish(config(a), JSON.stringify(discovery(account, options.notifyTargets, options.allowSend, removed)))
      }
      publish(config(a), JSON.stringify(clean))
      now[a] = Object.fromEntries(Object.entries(clean.cmps).map(([k, c]) => [k, c.p]))
    }
    for (const a of Object.keys(before)) if (!now[a]) publish(config(a), '')
    before = now
    writeFileSync(file, JSON.stringify(now), { mode: 0o600 })
  }

  const running = new Set()
  async function refresh(account) {
    if (running.has(account)) return
    running.add(account)
    // Lets OpenWA finish counting the message that has just arrived.
    await new Promise(done => setTimeout(done, 1000))
    running.delete(account)
    try {
      const s = await status(account)
      const a = slug(account)
      for (const [k, v] of [['connected', s.connected ? 'ON' : 'OFF'], ['call', s.call ? 'ON' : 'OFF'], ['unread', s.unread === null ? 'None' : String(s.unread)]]) {
        if (last.get(a + k) === v) continue
        last.set(a + k, v)
        publish(`openwa/${a}/${k}`, v)
      }
    } catch (e) { log('WARN', `MQTT state: ${e.message}`) }
  }

  if (options.allowSend) {
    for (const t of options.notifyTargets) targets.set(`openwa/${slug(t.account)}/notify_${slug(t.name)}/send`, t)
  }
  client.on('connect', () => {
    log('INFO', 'MQTT connected')
    last.clear()
    announce()
    publish(STATUS, 'online')
    client.subscribe(['homeassistant/status', ...targets.keys()], { qos: 1 })
    for (const a of options.accounts) refresh(a)
  })
  client.on('message', (topic, payload, packet) => {
    if (topic === 'homeassistant/status') { if (String(payload) === 'online' && !packet.retain) announce(); return }
    // A retained or repeated command must never send a message again.
    if (packet.retain || packet.dup) return
    const t = targets.get(topic)
    if (t) send(t, payload.toString('utf8'))
  })
  let failed = false
  client.on('error', e => { if (!failed) log('WARN', `MQTT: ${e.message}`); failed = true })
  setInterval(() => { for (const a of options.accounts) refresh(a) }, POLL_MS).unref()
  return { refresh }
}
