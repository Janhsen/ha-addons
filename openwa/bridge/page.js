const de = navigator.language.startsWith('de')
document.documentElement.lang = de ? 'de' : 'en'
const T = de ? {
  attach: 'Bild oder Datei anhängen', reply: 'Antworten', remove: 'Entfernen', tooBig: 'Die Datei ist größer als 10 MB.', react: 'Reagieren mit', answerTo: 'Antwort auf: ', unreact: 'Reaktion entfernen',
  heading: 'Nachrichten',
  starting: 'OpenWA startet …', lost: 'Die App antwortet nicht.', search: 'Suchen', settings: 'Konto und Kopplung',
  none: user => `Dem Benutzer „${user ?? '?'}“ ist kein Konto zugeordnet. Das legt die App-Option „Zugriff“ fest.`,
  pick: 'Wähle links einen Chat aus.', noChats: 'Noch keine Chats. Nach dem Koppeln kann das einige Minuten dauern.',
  noHits: 'Nichts gefunden.', inMessages: 'In Nachrichten', noMessages: 'Keine Nachrichten gespeichert.',
  older: 'Ältere anzeigen', write: 'Nachricht schreiben', send: 'Senden', sendOff: 'Senden ist in der App ausgeschaltet.',
  read: 'Als gelesen markieren', back: 'Zurück zur Liste', you: 'Du', group: 'Gruppe', failed: 'Nicht gesendet: ',
  today: 'Heute', yesterday: 'Gestern', ok: 'Verbunden', off: 'Nicht verbunden', offHint: 'Dieses Konto ist nicht verbunden. Öffne oben rechts „Konto und Kopplung“.',
  wait: 'Verbindung wird aufgebaut …', link: 'QR-Code anzeigen', unlink: 'Verknüpfung trennen', sure: 'Noch einmal tippen zum Trennen',
  scan: 'Auf dem Handy: WhatsApp → Einstellungen → Verknüpfte Geräte → Gerät hinzufügen. Dann diesen Code scannen:',
  states: { sent: 'Gesendet', delivered: 'Zugestellt', read: 'Gelesen', pending: 'Wird gesendet …', failed: 'Nicht gesendet' },
  types: { image: 'Bild', video: 'Video', audio: 'Audio', voice: 'Sprachnachricht', document: 'Dokument', sticker: 'Sticker', location: 'Standort', contact: 'Kontakt', poll: 'Umfrage', call: 'Anruf', revoked: 'Gelöschte Nachricht' },
  other: 'Nachricht (hier nicht darstellbar)', load: 'Datei laden',
} : {
  attach: 'Attach picture or file', reply: 'Reply', remove: 'Remove', tooBig: 'The file is larger than 10 MB.', react: 'React with', answerTo: 'Reply to: ', unreact: 'Remove reaction',
  heading: 'Messages',
  starting: 'OpenWA is starting …', lost: 'The app does not answer.', search: 'Search', settings: 'Account and linking',
  none: user => `No account is assigned to the user "${user ?? '?'}". The app option "Access" sets this.`,
  pick: 'Select a chat on the left.', noChats: 'No chats yet. This can take some minutes after linking.',
  noHits: 'Nothing found.', inMessages: 'In messages', noMessages: 'No stored messages.',
  older: 'Show older', write: 'Write a message', send: 'Send', sendOff: 'Sending is switched off in the app.',
  read: 'Mark as read', back: 'Back to the list', you: 'You', group: 'Group', failed: 'Not sent: ',
  today: 'Today', yesterday: 'Yesterday', ok: 'Connected', off: 'Not connected', offHint: 'This account is not connected. Open "Account and linking" at the top right.',
  wait: 'Connecting …', link: 'Show QR code', unlink: 'Unlink', sure: 'Tap again to unlink',
  scan: 'On the phone: WhatsApp → Settings → Linked devices → Link a device. Then scan this code:',
  states: { sent: 'Sent', delivered: 'Delivered', read: 'Read', pending: 'Sending …', failed: 'Not sent' },
  types: { image: 'Picture', video: 'Video', audio: 'Audio', voice: 'Voice message', document: 'Document', sticker: 'Sticker', location: 'Location', contact: 'Contact', poll: 'Poll', call: 'Call', revoked: 'Deleted message' },
  other: 'Message (cannot be shown here)', load: 'Load file',
}
const $ = id => document.getElementById(id)
// All texts from WhatsApp are set as text, never as HTML.
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e }
const S = { status: null, account: null, chats: [], chat: null, msgs: [], total: 0, settings: false, armed: false, hits: null, error: '', open: null, file: null, quote: null }

$('q').placeholder = $('q').ariaLabel = T.search
$('text').placeholder = $('text').ariaLabel = T.write
$('send').ariaLabel = $('send').title = T.send
$('heading').textContent = T.heading
$('read').textContent = T.read
$('back').ariaLabel = T.back
$('attach').ariaLabel = $('attach').title = T.attach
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
  $('tabs').hidden = S.status.accounts.length < 2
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

// The nodes are kept, so that redrawing the list does not load the pictures again.
const faces = new Map()
const initials = name => (/^\+?\d/.test(name) ? '' : name.split(/\s+/).map(w => [...w].find(c => /\p{L}/u.test(c)) ?? '').join('').slice(0, 2).toUpperCase())
function face(c, place) {
  const id = `${place} ${S.account} ${c.id}`
  if (!faces.has(id)) {
    const box = el('span', 'face', initials(nameOf(c)) || (c.id.endsWith('@g.us') ? '👥' : '👤'))
    box.ariaHidden = 'true'
    const img = Object.assign(new Image(), { alt: '', loading: 'lazy', src: url('picture', { chat: c.id }) })
    // Without a picture the initials stay; a later try may find one.
    img.onerror = () => { img.remove(); setTimeout(() => faces.delete(id), 600000) }
    box.append(img)
    faces.set(id, box)
  }
  return faces.get(id)
}

function chatButton(c, last, time) {
  const b = el('button', 'chat')
  b.ariaCurrent = String(c.id === S.chat?.id)
  b.append(last == null ? face(c, 'list') : el('span', 'face none'), el('span', 'name', nameOf(c)), el('span', 'when', shortTime(time ?? c.timestamp)), el('span', 'last', last ?? c.lastMessage ?? (T.types[c.lastMessageType] ?? '')))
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
    rows.push(el('h2', 'divider', T.inMessages))
    rows.push(...S.hits.map(h => chatButton(S.chats.find(c => c.id === h.chat) ?? { id: h.chat }, h.text, h.time)))
  }
  if (!rows.length) rows.push(el('div', 'hint soft', q ? T.noHits : T.noChats))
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

/** Reactions and reply for the message that was tapped. */
function actions(m) {
  const box = el('div', 'actions')
  const button = (label, text, run) => {
    const b = el('button', '', text)
    b.type = 'button'
    b.ariaLabel = label
    b.onclick = run
    return b
  }
  const react = emoji => async () => {
    const { chat } = S
    S.open = null
    drawMessages()
    try { await post(url('react'), { chat: chat.id, id: m.id, emoji }) } catch (e) { notice(T.failed + e.message) }
    setTimeout(() => loadMessages(), 800)
  }
  for (const e of ['👍', '❤️', '😂', '😮', '😢', '🙏']) box.append(button(`${T.react} ${e}`, e, react(e)))
  if (m.reactions.length) box.append(button(T.unreact, '✕', react('')))
  box.append(button(T.reply, T.reply, () => { S.quote = m; S.open = null; drawMessages(); drawDraft(); $('text').focus() }))
  return box
}

/** Shows what goes out with the next message: the quoted message and the file. */
function drawDraft() {
  const rows = []
  const add = (node, clear) => {
    const x = el('button', 'icon', '✕')
    x.type = 'button'
    x.ariaLabel = T.remove
    x.onclick = () => { clear(); drawDraft() }
    const row = el('div', 'item')
    row.append(node, x)
    rows.push(row)
  }
  if (S.quote) add(el('span', 'name', T.answerTo + (S.quote.text || T.types[S.quote.type] || T.other)), () => { S.quote = null })
  if (S.file) add(S.file.type.startsWith('image/') ? Object.assign(new Image(), { src: `data:${S.file.type};base64,${S.file.data}`, alt: S.file.name }) : el('span', 'name', S.file.name), () => { S.file = null })
  $('draft').replaceChildren(...rows)
  $('draft').hidden = !rows.length
}

const base64 = blob => new Promise((resolve, reject) => {
  const r = new FileReader()
  r.onload = () => resolve(r.result.slice(r.result.indexOf(',') + 1))
  r.onerror = () => reject(r.error)
  r.readAsDataURL(blob)
})

/** Photos are scaled down in the browser. This also removes the place stored in them. */
async function takeFile(file) {
  const { chat } = S
  let blob = file
  let name = file.name || 'file'
  if (file.type.startsWith('image/') && !['image/gif', 'image/svg+xml'].includes(file.type)) {
    const pic = await createImageBitmap(file).catch(() => null)
    if (pic) {
      const scale = Math.min(1, 2048 / Math.max(pic.width, pic.height))
      const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(pic.width * scale), height: Math.round(pic.height * scale) })
      const g = canvas.getContext('2d')
      g.fillStyle = '#fff'
      g.fillRect(0, 0, canvas.width, canvas.height)
      g.drawImage(pic, 0, 0, canvas.width, canvas.height)
      blob = await new Promise(done => canvas.toBlob(done, 'image/jpeg', 0.88))
      name = name.replace(/\.[^.]*$/, '') + '.jpg'
    }
  }
  if (blob.size > 10 * 1024 * 1024) return notice(T.tooBig)
  const data = await base64(blob)
  if (S.chat?.id !== chat?.id) return
  S.file = { name, type: blob.type, data }
  drawDraft()
}

// Up to three emoji are shown large and without a bubble.
let emoji = /^$/
try { emoji = new RegExp('^\\p{RGI_Emoji}{1,3}$', 'v') } catch { /* older browser */ }

function textNode(text) {
  const box = el('div', 'body')
  for (const part of text.split(/(https?:\/\/[^\s<>"]+)/)) {
    if (/^https?:\/\//.test(part)) box.append(Object.assign(el('a', '', part), { href: part, target: '_blank', rel: 'noopener noreferrer' }))
    else box.append(part)
  }
  return box
}

function drawMessages(stick, reveal) {
  const box = $('messages')
  const old = box.scrollHeight - box.scrollTop
  const atEnd = old - box.clientHeight < 80
  const nodes = []
  if (S.msgs.length < S.total) {
    const b = el('button', 'text more', T.older)
    b.onclick = () => { b.disabled = true; loadMessages(S.msgs.length) }
    nodes.push(b)
  }
  const list = [...S.msgs].reverse()
  const lastOut = list.findLast(m => m.out && T.states[m.status])
  // Messages of one person in a row belong together until an hour has passed.
  const breaks = (a, b) => !a || !b || b.time - a.time > 3600 || dayText(a.time) !== dayText(b.time)
  const joined = (a, b) => !breaks(a, b) && a.out === b.out && a.author === b.author
  list.forEach((m, i) => {
    const [before, after] = [list[i - 1], list[i + 1]]
    if (breaks(before, m)) {
      const d = el('div', 'day')
      d.append(el('b', '', dayText(m.time)), ' ' + clock(m.time))
      nodes.push(d)
    }
    const group = S.chat.isGroup && !m.out
    const row = el('div', `row${m.out ? ' out' : ''}${group ? ' group' : ''}${joined(before, m) ? '' : ' first'}${joined(m, after) ? '' : ' ends'}`)
    if (group && m.author && !joined(before, m)) row.append(el('div', 'author', m.author))
    if (group && !joined(m, after)) row.append(Object.assign(el('span', 'face', initials(m.author ?? '') || '👤'), { ariaHidden: 'true' }))
    if (m.quote != null) row.append(el('div', 'quote', m.quote || T.other))
    const file = media(m)
    if (file) { file.classList.add('file'); row.append(file) }
    if (m.text) {
      const big = !file && emoji.test(m.text)
      const bubble = el('div', big ? 'big' : 'bubble')
      bubble.append(textNode(m.text))
      row.append(bubble)
    } else if (!file) row.append(el('div', 'bubble note', T.types[m.type] ?? T.other))
    // The time of a single message appears on tap; screen readers always get it.
    if (m.reactions.length) {
      row.classList.add('reacted')
      const n = m.reactions.length
      row.append(el('div', 'reactions', [...new Set(m.reactions)].join('') + (n > 1 ? ` ${n}` : '')))
    }
    row.append(el('div', 'time', clock(m.time)))
    if (S.open === m.id) { row.classList.add('show'); if (S.status.allow_send) row.append(actions(m)) }
    row.tabIndex = 0
    const toggle = () => { S.open = S.open === m.id ? null : m.id; drawMessages(false, i === list.length - 1); $('messages').querySelectorAll('.row')[i]?.focus({ preventScroll: true }) }
    row.onclick = e => { if (!e.target.closest('a, video, audio, button')) toggle() }
    row.onkeydown = e => { if (e.key === 'Enter' && e.target === row) toggle() }
    if (m === lastOut || (m.out && m.status === 'failed')) row.append(el('div', m.status === 'failed' ? 'state bad' : 'state', T.states[m.status]))
    nodes.push(row)
  })
  if (!S.msgs.length) nodes.push(el('div', 'day', T.noMessages))
  box.replaceChildren(...nodes)
  const end = stick || reveal || atEnd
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
  S.open = S.file = S.quote = null
  drawDraft()
  S.msgs = []
  S.total = 0
  document.body.classList.toggle('open', !!c)
  $('thread').hidden = !c
  $('empty').hidden = !!c
  if (!c) return drawChats()
  $('title').textContent = nameOf(c)
  $('face').replaceChildren(face(c, 'head'))
  $('read').hidden = !(c.unreadCount > 0)
  $('messages').replaceChildren()
  $('text').disabled = $('send').disabled = $('attach').disabled = !S.status.allow_send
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
$('attach').onclick = () => $('file').click()
const pickFile = f => takeFile(f).catch(e => notice(T.failed + e.message))
$('file').onchange = () => { const f = $('file').files[0]; $('file').value = ''; if (f) pickFile(f) }
$('text').onpaste = e => { const f = e.clipboardData.files[0]; if (f) { e.preventDefault(); pickFile(f) } }
$('text').oninput = () => { $('text').style.height = 'auto'; $('text').style.height = $('text').scrollHeight + 2 + 'px' }
$('text').onkeydown = e => {
  // On a touch keyboard Enter makes a new line.
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(pointer: fine)').matches) { e.preventDefault(); $('compose').requestSubmit() }
}
$('compose').onsubmit = async e => {
  e.preventDefault()
  const text = $('text').value.trim()
  const { chat, file, quote } = S
  if ((!text && !file) || $('send').disabled) return
  $('send').disabled = true
  try {
    await post(url('send'), { chat: chat.id, text, quote: quote?.id, file })
    if (S.chat?.id === chat.id) { $('text').value = ''; $('text').oninput(); S.file = S.quote = null; drawDraft() }
    S.error = ''
    notice('')
    setTimeout(() => loadMessages(0, true), 600)
  } catch (err) { S.error = T.failed + err.message; notice(S.error) } finally { $('send').disabled = false }
}
tick()
setInterval(() => { if (!document.hidden) tick() }, 4000)
