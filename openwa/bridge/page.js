const de = navigator.language.startsWith('de')
document.documentElement.lang = de ? 'de' : 'en'
const T = de ? {
  starting: 'OpenWA startet …', lost: 'Die App antwortet nicht.', search: 'Suchen', settings: 'Konto und Kopplung',
  none: user => `Dem Benutzer „${user ?? '?'}“ ist kein Konto zugeordnet. Das legt die App-Option „Zugriff“ fest.`,
  pick: 'Wähle links einen Chat aus.', noChats: 'Noch keine Chats. Nach dem Koppeln kann das einige Minuten dauern.',
  noHits: 'Nichts gefunden.', inMessages: 'In Nachrichten', noMessages: 'Keine Nachrichten gespeichert.',
  older: 'Ältere anzeigen', write: 'Nachricht schreiben', send: 'Senden', sendOff: 'Senden ist in der App ausgeschaltet.',
  read: 'Als gelesen markieren', back: 'Zurück zur Liste', you: 'Du', group: 'Gruppe', failed: 'Nicht gesendet: ',
  today: 'Heute', yesterday: 'Gestern', ok: 'Verbunden', off: 'Nicht verbunden', offHint: 'Dieses Konto ist nicht verbunden. Öffne oben rechts „Konto und Kopplung“.',
  wait: 'Verbindung wird aufgebaut …', link: 'QR-Code anzeigen', unlink: 'Verknüpfung trennen', sure: 'Noch einmal tippen zum Trennen',
  scan: 'Auf dem Handy: WhatsApp → Einstellungen → Verknüpfte Geräte → Gerät hinzufügen. Dann diesen Code scannen:',
  states: { sent: 'gesendet', delivered: 'zugestellt', read: 'gelesen', pending: 'wird gesendet', failed: 'fehlgeschlagen' },
  types: { image: 'Bild', video: 'Video', audio: 'Audio', voice: 'Sprachnachricht', document: 'Dokument', sticker: 'Sticker', location: 'Standort', contact: 'Kontakt', poll: 'Umfrage', call: 'Anruf', revoked: 'Gelöschte Nachricht' },
  other: 'Nachricht (hier nicht darstellbar)', load: 'Datei laden',
} : {
  starting: 'OpenWA is starting …', lost: 'The app does not answer.', search: 'Search', settings: 'Account and linking',
  none: user => `No account is assigned to the user "${user ?? '?'}". The app option "Access" sets this.`,
  pick: 'Select a chat on the left.', noChats: 'No chats yet. This can take some minutes after linking.',
  noHits: 'Nothing found.', inMessages: 'In messages', noMessages: 'No stored messages.',
  older: 'Show older', write: 'Write a message', send: 'Send', sendOff: 'Sending is switched off in the app.',
  read: 'Mark as read', back: 'Back to the list', you: 'You', group: 'Group', failed: 'Not sent: ',
  today: 'Today', yesterday: 'Yesterday', ok: 'Connected', off: 'Not connected', offHint: 'This account is not connected. Open "Account and linking" at the top right.',
  wait: 'Connecting …', link: 'Show QR code', unlink: 'Unlink', sure: 'Tap again to unlink',
  scan: 'On the phone: WhatsApp → Settings → Linked devices → Link a device. Then scan this code:',
  states: { sent: 'sent', delivered: 'delivered', read: 'read', pending: 'sending', failed: 'failed' },
  types: { image: 'Picture', video: 'Video', audio: 'Audio', voice: 'Voice message', document: 'Document', sticker: 'Sticker', location: 'Location', contact: 'Contact', poll: 'Poll', call: 'Call', revoked: 'Deleted message' },
  other: 'Message (cannot be shown here)', load: 'Load file',
}
const $ = id => document.getElementById(id)
// All texts from WhatsApp are set as text, never as HTML.
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e }
const S = { status: null, account: null, chats: [], chat: null, msgs: [], total: 0, settings: false, armed: false, hits: null, error: '' }

$('q').placeholder = $('q').ariaLabel = T.search
$('text').placeholder = $('text').ariaLabel = T.write
$('send').textContent = T.send
$('read').textContent = T.read
$('back').ariaLabel = T.back
$('gear').textContent = '⚙︎'
$('gear').ariaLabel = $('gear').title = T.settings
$('empty').textContent = T.pick

async function get(path) {
  const r = await fetch(path)
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? r.status)
  return r.json()
}
async function post(path, body) {
  const r = await fetch(path, { method: 'POST', headers: { 'X-Requested-With': 'openwa-page', 'Content-Type': 'application/json' }, body: JSON.stringify(body ?? {}) })
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? r.status)
}
const url = (action, query) => `accounts/${S.account}/${action}${query ? '?' + new URLSearchParams(query) : ''}`
const current = () => S.status?.accounts.find(a => a.name === S.account)
const nameOf = c => c.name || (c.phone ? '+' + String(c.phone).replace(/\D/g, '') : c.id.endsWith('@c.us') ? '+' + c.id.split('@')[0] : c.id.split('@')[0])
const date = t => new Date(t * 1000)
const dayText = t => {
  const midnight = new Date().setHours(0, 0, 0, 0)
  if (t * 1000 >= midnight) return T.today
  if (t * 1000 >= midnight - 86400000) return T.yesterday
  return date(t).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
}
const clock = t => date(t).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
const shortTime = t => !t ? '' : dayText(t) === T.today ? clock(t) : date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'numeric', year: '2-digit' })

function notice(text) { $('notice').textContent = text ?? ''; $('notice').hidden = !text }

function drawTabs() {
  $('tabs').replaceChildren(...S.status.accounts.map(a => {
    const b = el('button', '', a.name)
    b.role = 'tab'
    b.ariaSelected = String(a.name === S.account)
    b.onclick = () => choose(a.name)
    return b
  }))
}

function drawAccount() {
  const a = current()
  const box = $('account')
  $('gear').ariaPressed = String(S.settings)
  for (const id of ['list', 'thread', 'empty']) $(id).hidden = S.settings || (id === 'thread' ? !S.chat : id === 'empty' ? !!S.chat : false)
  box.hidden = !S.settings
  if (!S.settings || !a) return
  const busy = ['initializing', 'authenticating'].includes(a.status)
  const parts = [el('h1', '', a.name), el('div', 'soft', a.connected ? T.ok : a.qr ? T.scan : busy ? T.wait : T.off)]
  if (a.qr) parts.push(Object.assign(new Image(), { src: a.qr, alt: 'QR' }))
  if (a.error && !a.connected) parts.push(el('p', 'soft', a.error))
  if (!a.qr && !busy) {
    const b = el('button', a.connected ? 'danger' : 'main', a.connected ? (S.armed ? T.sure : T.unlink) : T.link)
    b.onclick = async () => {
      if (a.connected && !S.armed) { S.armed = true; setTimeout(() => { S.armed = false; drawAccount() }, 5000); return drawAccount() }
      S.armed = false
      b.disabled = true
      try { await post(url(a.connected ? 'unlink' : 'link')) } catch (e) { notice(e.message) }
      tick()
    }
    parts.push(b)
  }
  box.replaceChildren(...parts)
}

function chatButton(c, last, time) {
  const b = el('button', 'chat')
  b.ariaCurrent = String(c.id === S.chat?.id)
  b.append(el('span', 'name', nameOf(c)), el('span', 'when', shortTime(time ?? c.timestamp)), el('span', 'last', last ?? c.lastMessage ?? (T.types[c.lastMessageType] ?? '')))
  if (c.unreadCount > 0 && last == null) b.append(el('span', 'badge', c.unreadCount))
  b.onclick = () => openChat(c)
  return b
}

function drawChats() {
  const q = $('q').value.trim().toLowerCase()
  const list = S.chats.filter(c => (q || !c.archived) && (!q || nameOf(c).toLowerCase().includes(q)))
    .sort((a, b) => (b.pinned - a.pinned) || (b.timestamp - a.timestamp))
  const rows = list.map(c => chatButton(c))
  if (q && S.hits?.length) {
    rows.push(el('div', 'last chat', T.inMessages))
    rows.push(...S.hits.map(h => chatButton(S.chats.find(c => c.id === h.chat) ?? { id: h.chat }, h.text, h.time)))
  }
  if (!rows.length) rows.push(el('div', 'chat soft', q ? T.noHits : T.noChats))
  $('chats').replaceChildren(...rows)
}

function media(m) {
  if (!m.media) return null
  const src = url('media', { chat: S.chat.id, id: m.id })
  const kind = m.mime?.split('/')[0]
  if (kind === 'image' && m.mime !== 'image/svg+xml') return Object.assign(new Image(), { src, alt: T.types.image, loading: 'lazy' })
  if (kind === 'video' || kind === 'audio') return Object.assign(el(kind), { src, controls: true, preload: 'none' })
  return Object.assign(el('a', '', m.file ?? T.load), { href: src, download: m.file ?? '' })
}

function drawMessages(stick) {
  const box = $('messages')
  const old = box.scrollHeight - box.scrollTop
  const atEnd = old - box.clientHeight < 80
  const nodes = []
  if (S.msgs.length < S.total) {
    const b = el('button', 'text more', T.older)
    b.onclick = () => { b.disabled = true; loadMessages(S.msgs.length) }
    nodes.push(b)
  }
  let day = ''
  for (const m of [...S.msgs].reverse()) {
    if (dayText(m.time) !== day) nodes.push(el('div', 'day', day = dayText(m.time)))
    const box = el('div', m.out ? 'msg out' : 'msg')
    if (S.chat.isGroup && !m.out && m.author) box.append(el('div', 'author', m.author))
    const file = media(m)
    if (file) box.append(file)
    if (m.text) box.append(el('div', '', m.text))
    else if (!file) box.append(el('div', 'soft', T.types[m.type] ?? T.other))
    box.append(el('div', 'meta', clock(m.time) + (m.out && T.states[m.status] ? ` · ${T.states[m.status]}` : '')))
    nodes.push(box)
  }
  if (!S.msgs.length) nodes.push(el('div', 'soft', T.noMessages))
  box.replaceChildren(...nodes)
  const end = stick || atEnd
  box.scrollTop = end ? box.scrollHeight : box.scrollHeight - old
  // Pictures get their height only after loading.
  if (end) for (const i of box.querySelectorAll('img')) i.onload = () => { box.scrollTop = box.scrollHeight }
}

let shown = ''
async function loadMessages(offset = 0, stick = false) {
  const { account, chat } = S
  if (!chat) return
  const r = await get(url('messages', { chat: chat.id, offset })).catch(e => { notice(e.message); return null })
  if (!r || S.account !== account || S.chat !== chat) return
  if (offset) S.msgs = [...S.msgs, ...r.messages.filter(m => !S.msgs.some(o => o.id === m.id))]
  else {
    // Keeps older messages that were loaded before.
    const ids = new Set(r.messages.map(m => m.id))
    const oldest = r.messages.at(-1)?.time ?? 0
    S.msgs = [...r.messages, ...S.msgs.filter(m => !ids.has(m.id) && m.time <= oldest)]
  }
  S.total = r.total
  const key = chat.id + S.total + JSON.stringify(S.msgs)
  if (key !== shown || stick) { shown = key; drawMessages(stick) }
}

function openChat(c) {
  S.chat = c
  S.error = ''
  S.msgs = []
  S.total = 0
  document.body.classList.toggle('open', !!c)
  $('thread').hidden = !c
  $('empty').hidden = !!c
  if (!c) return drawChats()
  $('title').textContent = nameOf(c)
  $('read').hidden = !(c.unreadCount > 0)
  $('messages').replaceChildren()
  $('text').disabled = $('send').disabled = !S.status.allow_send
  $('text').placeholder = S.status.allow_send ? T.write : T.sendOff
  drawChats()
  loadMessages(0, true)
}

function choose(name) {
  if (S.account === name && !S.settings) return
  S.account = name
  S.settings = false
  S.chats = []
  S.hits = null
  $('q').value = ''
  $('text').value = ''
  try { localStorage.setItem('openwa-account', name) } catch { /* not available */ }
  drawTabs()
  openChat(null)
  drawAccount()
  tick()
}

let busy = false
async function tick() {
  if (busy) return
  busy = true
  try {
    S.status = await get('status')
    const { accounts, ready, user } = S.status
    $('gear').hidden = !accounts.length
    if (!ready || !accounts.length) { $('app').hidden = true; return notice(ready ? T.none(user) : T.starting) }
    $('app').hidden = false
    if (!current()) {
      let saved = null
      try { saved = localStorage.getItem('openwa-account') } catch { /* not available */ }
      S.account = accounts.some(a => a.name === saved) ? saved : accounts[0].name
      S.settings = !current().connected
    }
    const account = S.account
    drawTabs()
    drawAccount()
    notice(S.error || (current().connected || S.settings ? '' : T.offHint))
    if (S.settings) return
    const list = await get(url('chats'))
    if (S.account !== account) return
    S.chats = list
    const c = S.chat && list.find(c => c.id === S.chat.id)
    if (c) { S.chat = c; $('read').hidden = !(c.unreadCount > 0) }
    drawChats()
    if (S.chat) await loadMessages()
  } catch { notice(T.lost) } finally { busy = false }
}

$('gear').onclick = () => { S.settings = !S.settings; drawAccount(); tick() }
$('back').onclick = () => openChat(null)
$('read').onclick = async () => {
  $('read').hidden = true
  try { await post(url('read'), { chat: S.chat.id }) } catch (e) { notice(e.message) }
  tick()
}
let timer
$('q').oninput = () => {
  clearTimeout(timer)
  S.hits = null
  drawChats()
  const q = $('q').value.trim()
  if (q.length < 3) return
  timer = setTimeout(async () => {
    const { account } = S
    const hits = await get(url('search', { q })).catch(() => [])
    if (S.account === account && $('q').value.trim() === q) { S.hits = hits; drawChats() }
  }, 400)
}
$('text').oninput = () => { $('text').style.height = 'auto'; $('text').style.height = $('text').scrollHeight + 2 + 'px' }
$('text').onkeydown = e => {
  // On a touch keyboard Enter makes a new line.
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(pointer: fine)').matches) { e.preventDefault(); $('compose').requestSubmit() }
}
$('compose').onsubmit = async e => {
  e.preventDefault()
  const text = $('text').value.trim()
  if (!text || $('send').disabled) return
  const chat = S.chat
  $('send').disabled = true
  try {
    await post(url('send'), { chat: chat.id, text })
    if (S.chat === chat || S.chat?.id === chat.id) { $('text').value = ''; $('text').oninput() }
    S.error = ''
    notice('')
    setTimeout(() => loadMessages(0, true), 600)
  } catch (err) { S.error = T.failed + err.message; notice(S.error) } finally { $('send').disabled = false }
}
tick()
setInterval(() => { if (!document.hidden) tick() }, 4000)
