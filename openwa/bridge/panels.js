// Menus, swipe gestures, settings, contact info, voice messages. Uses the helpers of page.js.

/* ---------- which part of the page is visible ---------- */
function drawPanels() {
  const { settings, info, chat } = S
  for (const [id, on] of [['gear', settings], ['tab-chats', !settings]]) { if (on) $(id).setAttribute('aria-current', 'page'); else $(id).removeAttribute('aria-current') }
  $('account').hidden = !settings
  $('info').hidden = settings || !info || !chat
  $('thread').hidden = settings || !chat
  $('empty').hidden = settings || !!chat
  document.body.classList.toggle('open', settings || !!chat)
  document.body.classList.toggle('chatting', !settings && !!chat)
  document.body.classList.toggle('info', !$('info').hidden)
  if (settings) drawSettings()
  if (!$('info').hidden) drawInfo()
}
function goBack() {
  if (S.settings && editing) { editing = null; settingsKey = '' }
  else if (S.info && !S.settings) S.info = false
  else if (S.settings) return openTab('chats')
  else if (S.chat) return openChat(null)
  else return $('ha').hidden || $('ha').click()
  drawPanels()
}

/* ---------- gestures ---------- */
const EDGE = 24
const actionLabel = (side, text, name) => { const l = el('div', `action ${side}`); l.ariaHidden = 'true'; l.append(icon(name), text); return l }

/** Horizontal swipe with an action behind each side, and a long press. */
function swipeable(node, { right, left, hold, max = 110 }) {
  let start = null, dx = 0, on = false, timer
  const reset = () => {
    clearTimeout(timer)
    if (on) { S.touching = false; node.swiped = true; setTimeout(() => { node.swiped = false }, 350) }
    on = false
    start = null
    node.style.translate = ''
    node.classList.remove('moving')
    node.parentElement?.classList.remove('armed')
  }
  node.addEventListener('touchstart', e => {
    const t = e.touches[0]
    node.swiped = false
    if (e.touches.length > 1 || t.clientX < EDGE) return
    start = { x: t.clientX, y: t.clientY }
    dx = 0
    if (hold) timer = setTimeout(() => { start = null; node.swiped = true; setTimeout(() => { node.swiped = false }, 700); hold() }, 480)
  }, { passive: true })
  node.addEventListener('touchmove', e => {
    if (!start) return
    const t = e.touches[0], x = t.clientX - start.x, y = t.clientY - start.y
    if (Math.abs(x) > 8 || Math.abs(y) > 8) clearTimeout(timer)
    if (!on && Math.abs(x) > 12 && Math.abs(x) > Math.abs(y) * 1.3 && (x > 0 ? right : left)) { on = S.touching = true; node.classList.add('moving') }
    if (!on) return
    dx = Math.max(left ? -max : 0, Math.min(right ? max : 0, x))
    node.style.translate = `${dx}px`
    node.parentElement?.classList.toggle('armed', Math.abs(dx) > max * 0.65)
  }, { passive: true })
  node.addEventListener('touchend', () => {
    const run = on && Math.abs(dx) > max * 0.65 ? (dx > 0 ? right : left) : null
    reset()
    run?.()
  })
  node.addEventListener('touchcancel', reset)
  node.addEventListener('click', e => { if (node.swiped) { e.stopImmediatePropagation(); e.preventDefault() } }, true)
}

// From the left edge: back.
{
  let start = null, side = null
  document.addEventListener('touchstart', e => {
    const t = e.touches[0]
    start = e.touches.length > 1 || $('lift') ? null : { x: t.clientX, y: t.clientY }
    side = null
  }, { passive: true })
  document.addEventListener('touchmove', e => {
    if (!start) return
    const t = e.touches[0], x = t.clientX - start.x, y = t.clientY - start.y
    if (!side && Math.abs(y) > 12 && Math.abs(y) > Math.abs(x)) { start = null; return }
    if (!side && start.x < EDGE && x > 60) side = 'back'
  }, { passive: true })
  const end = () => {
    if (side === 'back' && matchMedia('(max-width: 700px)').matches) goBack()
    start = side = null
  }
  document.addEventListener('touchend', end)
  document.addEventListener('touchcancel', () => { if (side === 'back') side = null; end() })
}

/* ---------- menus ---------- */
/** One item stays sharp in front of the blurred page, reactions above and actions below. */
function popup({ from, sharp, emojis = [], items, right, below, label }) {
  const at = from.getBoundingClientRect()
  const lift = el('div')
  lift.id = 'lift'
  if (!sharp) lift.className = 'plain'
  lift.role = 'dialog'
  lift.ariaModal = 'true'
  lift.ariaLabel = label
  const close = () => { lift.remove(); document.removeEventListener('keydown', keys, true); if (from.isConnected) from.focus({ preventScroll: true }) }
  const button = (name, content, run, cls) => {
    const b = el('button', cls)
    b.type = 'button'
    b.ariaLabel = name
    b.append(...content)
    b.onclick = () => { close(); run() }
    return b
  }
  const bar = el('div', 'emojis glass')
  bar.append(...emojis.map(([e, run]) => button(`${T.react} ${e}`, [e], run)))
  const menu = el('div', 'menu glass')
  menu.append(...items.filter(Boolean).map(([text, name, run, cls]) => button(text, [icon(name), el('span', '', text)], run, cls)))
  if (!menu.children.length) return
  if (sharp) { sharp.inert = true; sharp.style.width = `${at.width}px`; lift.append(sharp) }
  if (emojis.length) lift.append(bar)
  lift.append(menu)
  const keys = e => {
    if (e.key === 'Escape') { e.stopPropagation(); return close() }
    if (e.key !== 'Tab') return
    const all = [...lift.querySelectorAll('.emojis button, .menu button')]
    e.preventDefault()
    all[(all.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1) + all.length) % all.length].focus()
  }
  // The finger that opened the menu by a long press must not close it.
  const opened = Date.now()
  lift.onclick = e => { if (e.target === lift && Date.now() - opened > 350) close() }
  lift.oncontextmenu = e => e.preventDefault()
  document.addEventListener('keydown', keys, true)
  document.body.append(lift)
  // Everything stays on the screen: a long message is cut, the parts move up or down together.
  const above = emojis.length ? bar.offsetHeight + 8 : 0
  const whole = sharp ? sharp.offsetHeight : 0
  const height = Math.min(whole, document.body.clientHeight - above - menu.offsetHeight - 40)
  const top = Math.max(16 + above, Math.min(sharp ? at.top : below ? at.bottom : at.top - menu.offsetHeight - 16, document.body.clientHeight - height - menu.offsetHeight - 24))
  const place = (node, y) => {
    const x = right ? at.right - node.offsetWidth : at.left
    Object.assign(node.style, { left: `${Math.max(8, Math.min(x, innerWidth - node.offsetWidth - 8))}px`, top: `${y}px` })
    // It grows out of the thing that was touched.
    node.style.transformOrigin = `${right ? '100%' : '0'} ${node === bar || !(sharp || below) ? '100%' : '0'}`
  }
  if (sharp) Object.assign(sharp.style, { left: `${at.left}px`, top: `${top}px`, maxHeight: `${height}px`, overflow: height < whole ? 'hidden' : '' })
  place(menu, top + height + 8)
  if (above) place(bar, top - above)
  menu.querySelector('button').focus({ preventScroll: true })
}

const copyText = text => navigator.clipboard?.writeText(text).catch(() => {})
function reply(m) { if (S.edit) { S.edit = null; $('text').value = '' } S.quote = m; drawDraft(); $('text').focus() }

function messageMenu(m, row) {
  const can = S.status.allow_send
  const react = emoji => async () => {
    const { chat } = S
    try { await post(url('react'), { chat: chat.id, id: m.id, emoji }) } catch (e) { notice(T.failed + e.message) }
    setTimeout(() => loadMessages(), 800)
  }
  const sharp = row.cloneNode(true)
  sharp.querySelector(':scope > .meta:not(.over)')?.remove()
  sharp.querySelector('.pass')?.remove()
  popup({
    from: row, sharp, right: m.out, label: T.menu,
    emojis: can ? ['👍', '❤️', '😂', '😮', '😢', '🙏'].map(e => [e, react(e)]) : [],
    items: [can && [T.reply, 'reply', () => reply(m)], m.text && [T.copy, 'copy', () => copyText(m.text)], can && [T.forward, 'forward', () => forwardMessage(m)], can && editable(m) && [T.editMessage, 'edit', () => startEdit(m)], can && m.reactions.length && [T.unreact, 'close', react('')], can && [T.deleteMessage, 'trash', () => deleteMessage(m), 'bad']],
  })
}

function deleteMessage(m) {
  const { chat } = S
  const run = everyone => async () => {
    close()
    try { await post(url('delete'), { chat: chat.id, id: m.id, everyone }) } catch (e) { notice(e.message) }
    setTimeout(() => loadMessages(), 600)
  }
  const button = (text, everyone) => { const b = Object.assign(el('button', 'danger', text), { type: 'button' }); b.onclick = run(everyone); return b }
  const close = sheet(T.deleteMessage, el('p', 'soft', T.deleteHint), ...(m.out ? [button(T.forAll, true)] : []), button(T.forMe, false))
}

// WhatsApp accepts changes of the text for 15 minutes.
const editable = m => m.out && m.text && !m.media && Date.now() / 1000 - m.time < 14 * 60
function startEdit(m) {
  S.quote = S.file = null
  S.edit = m
  $('text').value = m.text
  $('text').oninput()
  drawDraft()
  $('text').focus()
}
async function changeText(m, text) {
  const { chat } = S
  $('send').disabled = true
  try {
    if (text !== m.text) await post(url('edit'), { chat: chat.id, id: m.id, text })
    if (S.edit !== m) return
    S.edit = null
    $('text').value = ''
    $('text').oninput()
    drawDraft()
    notice('')
    setTimeout(() => loadMessages(), 600)
  } catch (e) { notice(T.failed + e.message); sendState() }
}

/** A dialog: from below on the phone, in the middle on wide screens. */
function sheet(title, ...content) {
  $('toast')?.remove()
  const wrap = el('div')
  wrap.id = 'sheet'
  const box = el('div', 'box glass')
  box.role = 'dialog'
  box.ariaModal = 'true'
  box.ariaLabel = title
  const back = document.activeElement
  const close = () => { wrap.remove(); document.removeEventListener('keydown', keys, true); back?.focus?.({ preventScroll: true }) }
  const keys = e => {
    if (e.key === 'Escape') { e.stopPropagation(); return close() }
    if (e.key !== 'Tab') return
    const all = [...box.querySelectorAll('button:not(:disabled), input')]
    const at = all.indexOf(document.activeElement)
    if (e.shiftKey ? at <= 0 : at === all.length - 1) { e.preventDefault(); all.at(e.shiftKey ? -1 : 0).focus() }
  }
  const grip = el('div', 'grip')
  const top = bar(title, close, 'close')
  box.append(grip, top, ...content)
  // Pulling it down closes it: anywhere, except in a list that is scrolled or in a text field.
  let from = null, dy = 0
  box.addEventListener('touchstart', e => {
    const list = e.target.closest('.pick, .answers')
    from = e.touches.length > 1 || e.target.closest('input') || (list && list.scrollTop > 0) ? null : e.touches[0].clientY
    dy = 0
  }, { passive: true })
  box.addEventListener('touchmove', e => {
    if (from == null) return
    dy = e.touches[0].clientY - from
    // Upwards the list scrolls.
    if (dy < -4 && e.target.closest('.pick, .answers')) { from = null; return }
    if (dy <= 0) return
    e.preventDefault()
    box.style.transition = 'none'
    box.style.transform = `translateY(${dy}px)`
  }, { passive: false })
  const end = () => {
    if (from == null) return
    from = null
    box.style.transition = ''
    if (dy <= 70) { box.style.transform = ''; return }
    box.style.transform = 'translateY(110%)'
    setTimeout(close, calm() ? 0 : 200)
  }
  box.addEventListener('touchend', end)
  box.addEventListener('touchcancel', end)
  wrap.append(box)
  wrap.onclick = e => { if (e.target === wrap) close() }
  document.addEventListener('keydown', keys, true)
  document.body.append(wrap)
  return close
}

$('new').onclick = () => {
  const form = el('form', 'form')
  const input = Object.assign(el('input'), { type: 'tel', placeholder: T.number, ariaLabel: T.number, autocomplete: 'off' })
  const go = Object.assign(el('button', 'main', T.open), { type: 'submit' })
  const say = el('p', 'soft', T.numberHint)
  say.role = 'status'
  form.append(input, say, go)
  const close = sheet(T.newChat, form)
  input.focus()
  form.onsubmit = async e => {
    e.preventDefault()
    const digits = input.value.trim().replace(/^00/, '+').replace(/[\s()/.-]/g, '')
    if (!/^\+[1-9]\d{6,14}$/.test(digits)) { say.textContent = T.badNumber; return }
    const phone = digits.slice(1)
    const same = S.chats.find(c => c.id === `${phone}@c.us` || String(c.phone ?? '').replace(/\D/g, '') === phone)
    if (same) { close(); return openChat(same) }
    go.disabled = true
    try {
      const { chat } = await get(url('check', { number: digits }))
      if (!chat) { say.textContent = T.notFound; return }
      close()
      openChat(S.chats.find(c => sameChat(c, chat)) ?? { id: chat, name: '', phone, isGroup: false, unreadCount: 0 })
    } catch (err) { say.textContent = err.message } finally { go.disabled = false }
  }
}

/** Opens the camera for a chat. The choice is the tap that the browser asks for. */
$('cam').onclick = () => {
  const input = Object.assign(el('input'), { type: 'search', placeholder: T.search, ariaLabel: T.search, autocomplete: 'off' })
  const list = el('div', 'pick')
  const draw = () => {
    const q = input.value.trim().toLowerCase()
    list.replaceChildren(...S.chats.filter(c => !c.archived && nameOf(c).toLowerCase().includes(q)).sort((a, b) => (b.pinned - a.pinned) || (b.timestamp - a.timestamp)).map(c => {
      const b = action(nameOf(c), () => { close(); openChat(c); $('shot').click() })
      b.prepend(face(c, 'camera'))
      return b
    }))
  }
  input.oninput = draw
  draw()
  const close = sheet(T.photoTo, input, list)
}
$('more').onclick = () => {
  const unread = S.chats.filter(c => !c.archived && c.unreadCount > 0), stored = S.chats.some(c => c.archived)
  popup({
    from: $('more'), below: true, label: T.more,
    items: [
      unread.length && [T.allRead(unread.length), 'checks', async () => {
        for (const c of unread) { c.unreadCount = 0; await post(url('read'), { chat: c.id }).catch(e => notice(e.message)) }
        tick()
      }],
      stored && [T.archivedRow, 'box', () => { S.view = 'archive'; drawChats() }],
      [T.newChat, 'edit', () => $('new').click()],
    ],
  })
}

function forwardMessage(m) {
  const { chat, account } = S
  const picked = new Set()
  const input = Object.assign(el('input'), { type: 'search', placeholder: T.search, ariaLabel: T.search, autocomplete: 'off' })
  const list = el('div', 'pick')
  const say = el('p', 'soft')
  say.role = 'status'
  const go = Object.assign(el('button', 'main'), { type: 'button' })
  const draw = () => {
    go.textContent = T.forwardTo(picked.size)
    go.disabled = !picked.size
    const q = input.value.trim().toLowerCase()
    list.replaceChildren(...S.chats.filter(c => nameOf(c).toLowerCase().includes(q)).sort((a, b) => b.timestamp - a.timestamp).map(c => {
      const row = el('label', 'cell')
      const box = Object.assign(el('input', 'tick'), { type: 'checkbox', checked: picked.has(c) })
      box.onchange = () => {
        if (box.checked && picked.size >= 5) { box.checked = false; say.textContent = T.forwardMax; return }
        say.textContent = ''
        picked[box.checked ? 'add' : 'delete'](c)
        go.textContent = T.forwardTo(picked.size)
        go.disabled = !picked.size
      }
      row.append(face(c, 'forward'), el('span', 'label', nameOf(c)), box)
      return row
    }))
  }
  input.oninput = draw
  draw()
  const close = sheet(T.forward, input, list, say, go)
  go.onclick = async () => {
    go.disabled = true
    const failed = []
    // One after the other; nothing is tried twice.
    for (const c of picked) {
      try { await post(`accounts/${account}/forward`, { chat: chat.id, id: m.id, to: c.id }) } catch { failed.push(nameOf(c)) }
    }
    close()
    toast(failed.length ? T.forwardFailed(failed.join(', ')) : T.forwarded)
    tick()
  }
}

function toast(text) {
  $('toast')?.remove()
  const t = el('div', 'glass', text)
  t.id = 'toast'
  t.role = 'status'
  document.body.append(t)
  setTimeout(() => t.remove(), 4000)
}

/** Changes a chat in WhatsApp. The list shows it at once and corrects itself with the next answer. */
async function changeChat(c, action, on) {
  const key = { pin: 'pinned', archive: 'archived', mute: 'muted' }[action]
  if (key) c[key] = on
  drawChats()
  drawPanels()
  try { await post(url(action), { chat: c.id, on }) } catch (e) { if (key) c[key] = !on; notice(e.message); drawChats(); drawPanels() }
  tick()
}

function chatMenu(c, row) {
  const sharp = row.cloneNode(true)
  sharp.style.translate = ''
  popup({
    from: row, sharp, label: T.chatMenu,
    items: [
      [c.pinned ? T.unpin : T.pin, 'pin', () => changeChat(c, 'pin', !c.pinned)],
      c.unreadCount > 0 ? [T.readLong, 'check', () => changeChat(c, 'read')] : [T.markUnread, 'dot', () => changeChat(c, 'unread')],
      [c.muted ? T.unmute : T.mute, 'mute', () => changeChat(c, 'mute', !c.muted)],
      [c.archived ? T.unarchive : T.archive, 'box', () => changeChat(c, 'archive', !c.archived)],
      [T.info, 'info', () => { openChat(c); showInfo() }],
    ],
  })
}

/* ---------- building blocks of settings and info ---------- */
const group = (title, rows, hint) => {
  const g = el('div', 'block')
  if (title) g.append(el('h2', '', title))
  const box = el('div', 'rows')
  box.append(...rows.filter(Boolean))
  g.append(box)
  if (hint) g.append(el('p', '', hint))
  return g
}
const cell = (label, value, cls = '') => { const c = el('div', `cell ${cls}`); c.append(el('span', 'label', label)); if (value != null) c.append(value instanceof Node ? value : el('span', 'value', value)); return c }
const action = (label, run, cls = '', name = null) => { const c = el('button', `cell ${cls}`); c.type = 'button'; c.append(el('span', 'label', label)); if (name) c.append(icon(name)); c.onclick = run; return c }
const lead = (name, node) => { node.prepend(icon(name)); node.classList.add('led'); return node }
const toggle = (label, on, run) => {
  const i = Object.assign(el('input'), { type: 'checkbox', checked: on })
  i.role = 'switch'
  i.onchange = () => run(i.checked)
  const c = el('label', 'cell')
  c.append(el('span', 'label', label), i)
  return c
}
const choice = (label, names, index, run) => {
  const box = el('div', 'seg')
  box.role = 'group'
  box.ariaLabel = label
  box.append(...names.map((n, i) => { const b = el('button', '', n); b.type = 'button'; b.ariaPressed = String(i === index); b.onclick = () => run(i); return b }))
  const c = el('div', 'cell column')
  c.append(el('span', 'label', label), box)
  return c
}
const bar = (title, run, name = 'back') => {
  const top = el('div', 'bar')
  if (!run) { top.append(el('h1', 'large', title)); return top }
  const b = el('button', 'ib glass')
  b.type = 'button'
  b.ariaLabel = name === 'back' ? T.back : T.close
  b.append(icon(name))
  b.onclick = run
  top.append(b, el('h1', '', title))
  return top
}

/* ---------- settings ---------- */
const ownChat = a => ({ id: a.phone ? `${a.phone}@c.us` : `${a.name}@lid`, name: a.push || a.name })
const local = {
  get: (k, other) => { try { return JSON.parse(localStorage.getItem(`openwa-${k}`)) ?? other } catch { return other } },
  set: (k, v) => { try { localStorage.setItem(`openwa-${k}`, JSON.stringify(v)) } catch { /* not available */ } },
}
function applyLook() {
  document.body.dataset.bubble = ['blue', 'green'][local.get('bubble', 0)] ?? 'blue'
  document.body.dataset.wall = ['', 'blue', 'green', 'sand'][local.get('wall', 0)] ?? ''
  document.documentElement.style.colorScheme = ['', 'light', 'dark'][local.get('theme', 0)] ?? ''
  document.documentElement.style.fontSize = ['', '112.5%', '125%'][local.get('size', 0)] ?? ''
}
let settingsKey = '', editing = null
function drawSettings() {
  const a = current()
  if (!a) return
  // Only when something changed, so that typed text and the focus stay.
  const key = JSON.stringify([a, S.armed, S.templates, editing?.index, ['theme', 'size', 'wall', 'bubble'].map(k => local.get(k)), S.status.allow_send])
  if (key === settingsKey && $('account').children.length) return
  settingsKey = key
  const redraw = () => { settingsKey = ''; drawSettings() }
  if (editing) return $('account').replaceChildren(bar(editing.index == null ? T.newTemplate : T.templates, () => { editing = null; redraw() }), templateForm(redraw))

  const hero = el('div', 'hero')
  hero.append(face(ownChat(a), 'me'), el('h2', '', a.push || a.name), el('div', 'soft', a.phone ? phoneText(a.phone) : ''))
  const parts = [bar(''), hero]
  const busy = ['initializing', 'authenticating'].includes(a.status)
  const state = el('span', 'value')
  state.append(el('span', `state ${a.connected ? 'ok' : ''}`), a.connected ? T.ok : busy ? T.wait : T.off)
  const rows = [lead('user', cell(a.name, state))]
  if (a.qr) {
    const c = el('div', 'cell column')
    c.append(el('span', '', T.scan), Object.assign(new Image(), { src: a.qr, alt: 'QR', className: 'qr' }))
    rows.push(c)
  }
  if (a.error && !a.connected) rows.push(cell(a.error))
  if (!a.qr && !busy) rows.push(action(a.connected ? (S.armed ? T.sure : T.unlink) : T.link, async e => {
    if (a.connected && !S.armed) { S.armed = true; setTimeout(() => { S.armed = false; if (S.settings) drawSettings() }, 5000); return drawSettings() }
    S.armed = false
    e.currentTarget.disabled = true
    try { await post(url(a.connected ? 'unlink' : 'link')) } catch (err) { notice(err.message) }
    redraw()
    tick()
  }, a.connected ? 'bad' : 'act'))
  parts.push(group(T.account, rows))
  const pick = k => i => { local.set(k, i); applyLook(); redraw() }
  parts.push(group(T.look, [choice(T.theme, [T.auto, T.light, T.dark], local.get('theme', 0), pick('theme')), choice(T.size, T.sizes, local.get('size', 0), pick('size')), choice(T.bubble, T.bubbles, local.get('bubble', 0), pick('bubble')), choice(T.wallpaper, T.wallpapers, local.get('wall', 0), pick('wall'))]))
  if (S.status.allow_send) parts.push(group(T.templates, [
    ...S.templates.map((t, index) => lead('list', action(t.name || t.text, () => { editing = { ...t, index }; redraw() }, '', 'chevron'))),
    lead('plus', action(T.newTemplate, () => { editing = { name: '', text: '', index: null }; redraw() }, 'act')),
  ]))
  parts.push(group(T.app, [
    lead('up', cell(T.sending, S.status.allow_send ? T.on : T.no)),
    lead('photo', cell(T.mediaRow, S.status.media ? T.stored : T.notStored)),
    lead('clock', cell(T.keep, S.status.retention ? T.days(S.status.retention) : T.forever)),
  ], T.appHint))
  $('account').replaceChildren(...parts)
}

function templateForm(redraw) {
  const form = el('form', 'form')
  const name = Object.assign(el('input'), { value: editing.name, maxLength: 40, placeholder: T.tplName, ariaLabel: T.tplName })
  const text = Object.assign(el('textarea'), { value: editing.text, maxLength: 1000, rows: 5, placeholder: T.tplText, ariaLabel: T.tplText, required: true })
  const save = Object.assign(el('button', 'main', T.save), { type: 'submit' })
  form.append(name, text, save)
  const store = async list => {
    try { await post(url('templates'), { templates: list }); S.templates = list; editing = null; redraw() } catch (e) { notice(e.message) }
  }
  form.onsubmit = e => {
    e.preventDefault()
    const t = { name: name.value.trim(), text: text.value.trim() }
    if (!t.text) return
    store(editing.index == null ? [...S.templates, t] : S.templates.map((o, i) => (i === editing.index ? t : o)))
  }
  if (editing.index != null) {
    const del = Object.assign(el('button', 'danger', T.del), { type: 'button' })
    del.onclick = () => store(S.templates.filter((_, i) => i !== editing.index))
    form.append(del)
  }
  return form
}

/** Everything that can be added, as a tray of tiles. */
$('attach').onclick = () => {
  // The tray takes the place of the keyboard.
  $('text').blur()
  const grid = el('div', 'tiles')
  const tile = (text, name, colour, run) => {
    const b = el('button', 'tile')
    b.type = 'button'
    const sign = el('span')
    sign.dataset.colour = colour
    sign.append(icon(name))
    b.append(sign, text)
    b.onclick = () => { close(); run() }
    grid.append(b)
  }
  tile(T.photos, 'photo', 'blue', () => $('photo').click())
  if (matchMedia('(pointer: coarse)').matches) tile(T.camera, 'camera', 'grey', () => $('shot').click())
  tile(T.place, 'map', 'green', sendPlace)
  tile(T.contact, 'user', 'grey', sendContact)
  tile(T.document, 'file', 'sky', () => $('file').click())
  tile(T.poll, 'bars', 'amber', sendPoll)
  tile(T.tplShort, 'list', 'violet', () => popup({
    from: $('attach'), label: T.templates,
    items: [
      ...S.templates.map(t => [t.name || t.text, 'up', () => { $('text').value = t.text; $('text').oninput(); $('text').focus() }]),
      [T.edit, 'edit', () => openTab('settings'), 'act'],
    ],
  }))
  const close = sheet(T.attach, grid)
  $('sheet').classList.add('tray')
}

/** Sends one of the extras to the chat it was opened for. Nothing is sent twice. */
async function sendExtra(account, chat, body, button, close) {
  button.disabled = true
  try {
    await post(`accounts/${account}/extra`, { chat: chat.id, ...body })
    close()
    setTimeout(() => { if (S.chat?.id === chat.id) loadMessages(0, true) }, 700)
  } catch (e) { close(); notice(e.refused === false ? T.unsure : T.failed + e.message) }
}
const mainButton = text => Object.assign(el('button', 'main', text), { type: 'button', disabled: true })

async function sendPlace() {
  const { account, chat } = S
  const say = el('p', '', T.locating)
  say.role = 'status'
  const go = mainButton(T.sendPlace)
  const close = sheet(T.place, say, go)
  let at = null, note = ''
  try {
    const p = await new Promise((done, fail) => navigator.geolocation.getCurrentPosition(done, fail, { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }))
    at = { lat: p.coords.latitude, lon: p.coords.longitude }
    note = T.exact(Math.round(p.coords.accuracy))
  } catch {
    const p = await get(`accounts/${account}/position`).catch(() => null)
    if (p) { at = { lat: p.lat, lon: p.lon }; note = [T.fromHa(`${shortTime(p.time)}`), p.accuracy && T.exact(Math.round(p.accuracy))].filter(Boolean).join(', ') }
  }
  if (!at) { say.textContent = T.noPlace; return }
  const link = Object.assign(el('a', '', T.openMap), { href: `https://maps.apple.com/?ll=${at.lat},${at.lon}&q=${encodeURIComponent(T.here)}`, target: '_blank', rel: 'noopener noreferrer' })
  say.replaceChildren(`${T.here}, ${note}. `, link)
  go.disabled = false
  go.onclick = () => sendExtra(account, chat, { kind: 'location', ...at }, go, close)
}

function sendContact() {
  const { account, chat } = S
  const input = Object.assign(el('input'), { type: 'search', placeholder: T.search, ariaLabel: T.search, autocomplete: 'off' })
  const list = el('div', 'pick')
  const go = mainButton(T.sendContact())
  let picked = null
  const people = S.chats.filter(c => !c.isGroup && c.name && phoneOf(c)).sort((a, b) => a.name.localeCompare(b.name))
  const draw = () => {
    const q = input.value.trim().toLowerCase()
    list.replaceChildren(...people.filter(c => c.name.toLowerCase().includes(q)).map(c => {
      const b = action(c.name, () => { picked = c; go.disabled = false; go.textContent = T.sendContact(c.name); draw() }, '', picked === c ? 'check' : null)
      b.ariaPressed = String(picked === c)
      b.prepend(face(c, 'contact'))
      return b
    }))
  }
  input.oninput = draw
  draw()
  const close = sheet(T.contact, input, list, go)
  go.onclick = () => sendExtra(account, chat, { kind: 'contact', name: picked.name, number: phoneOf(picked) }, go, close)
}

function sendPoll() {
  const { account, chat } = S
  const question = Object.assign(el('input'), { type: 'text', maxLength: 255, placeholder: T.question, ariaLabel: T.question })
  const list = el('div', 'answers')
  const go = mainButton(T.sendPoll)
  let multiple = false
  const answers = () => [...list.children].map(i => i.value.trim()).filter(Boolean)
  const check = () => {
    // One more empty line as soon as the last one is used.
    if (list.lastChild?.value.trim() && list.children.length < 12) add()
    const a = answers()
    go.disabled = !question.value.trim() || a.length < 2 || new Set(a).size < a.length
  }
  const add = () => { const n = list.children.length + 1; list.append(Object.assign(el('input'), { type: 'text', maxLength: 100, placeholder: T.option(n), ariaLabel: T.option(n), oninput: check })) }
  add(); add()
  question.oninput = check
  const close = sheet(T.poll, question, list, toggle(T.multiple, false, on => { multiple = on }), go)
  question.focus()
  go.onclick = () => sendExtra(account, chat, { kind: 'poll', question: question.value, options: answers(), multiple }, go, close)
}

/* ---------- menu of the chat, search ---------- */
const phoneOf = c => String(c.phone || (c.id.endsWith('@c.us') ? c.id.split('@')[0] : '')).replace(/\D/g, '')
const showInfo = () => { S.info = true; drawPanels(); slide($('info'), 1) }
$('who').onclick = () => {
  const c = S.chat
  popup({
    from: $('who'), below: true, label: nameOf(c),
    items: [
      [T.info, 'info', showInfo],
      [T.searchChat, 'search', searchChat],
      [c.muted ? T.unmute : T.mute, 'mute', () => changeChat(c, 'mute', !c.muted)],
      [c.pinned ? T.unpin : T.pin, 'pin', () => changeChat(c, 'pin', !c.pinned)],
      [c.archived ? T.unarchive : T.archive, 'box', () => changeChat(c, 'archive', !c.archived)],
    ],
  })
}
function searchChat() {
  const { chat, account } = S
  const input = Object.assign(el('input'), { type: 'search', placeholder: T.searchChat, ariaLabel: T.searchChat, autocomplete: 'off' })
  const list = el('div', 'pick')
  const close = sheet(T.searchChat, input, list)
  let wait
  input.oninput = () => {
    clearTimeout(wait)
    const q = input.value.trim()
    if (q.length < 2) return list.replaceChildren()
    wait = setTimeout(async () => {
      const hits = await get(`accounts/${account}/search?${new URLSearchParams({ q, chat: chat.id })}`).catch(() => [])
      if (input.value.trim() !== q) return
      list.replaceChildren(...hits.map(h => {
        const b = el('button', 'cell found')
        b.type = 'button'
        b.append(el('span', 'label', h.text), el('span', 'value', shortTime(h.time)))
        b.onclick = () => { close(); jumpTo(h) }
        return b
      }))
      if (!hits.length) list.append(el('p', 'hint', T.noHits))
    }, 300)
  }
  input.focus()
}
/** Loads older messages until the found one is there. */
async function jumpTo(hit) {
  const { chat } = S
  const find = () => S.msgs.find(m => m.time === hit.time && m.text === hit.text)
  for (let i = 0; i < 20 && !find() && S.msgs.length < S.total; i++) {
    const n = S.msgs.length
    await loadMessages(n)
    if (S.chat !== chat && S.chat?.id !== chat.id || S.msgs.length === n) break
  }
  const m = find()
  const row = m && [...$('messages').querySelectorAll('.row')].find(r => r.dataset.id === m.id)
  if (!row) return toast(T.noHits)
  row.scrollIntoView({ block: 'center' })
  row.classList.add('hit')
  setTimeout(() => row.classList.remove('hit'), 1800)
}

/* ---------- player for voice messages ---------- */
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
function player(src) {
  const box = el('div', 'player')
  const audio = Object.assign(new Audio(), { preload: 'metadata', src })
  const button = el('button', 'ib')
  button.type = 'button'
  const range = Object.assign(el('input'), { type: 'range', min: 0, max: 1000, value: 0, ariaLabel: T.position })
  const time = el('span', 'time', '0:00')
  const speed = el('button', 'speed', '1×')
  speed.type = 'button'
  speed.ariaLabel = T.speed
  const draw = () => {
    const long = Number.isFinite(audio.duration) ? audio.duration : 0
    button.replaceChildren(icon(audio.paused ? 'play' : 'pause'))
    button.ariaLabel = audio.paused ? T.play : T.pause
    box.classList.toggle('on', !audio.paused)
    if (long) { range.value = audio.currentTime / long * 1000; range.style.setProperty('--at', `${audio.currentTime / long * 100}%`) }
    time.textContent = mmss(audio.currentTime || long)
  }
  for (const e of ['play', 'pause', 'timeupdate', 'loadedmetadata', 'ended']) audio.addEventListener(e, draw)
  button.onclick = () => {
    if (!audio.paused) return audio.pause()
    for (const other of document.querySelectorAll('.player.on')) other.querySelector('button').click()
    audio.play().catch(e => notice(e.message))
  }
  range.oninput = () => { if (Number.isFinite(audio.duration)) audio.currentTime = range.value / 1000 * audio.duration }
  speed.onclick = () => { audio.playbackRate = { 1: 1.5, 1.5: 2, 2: 1 }[audio.playbackRate] ?? 1; speed.textContent = `${String(audio.playbackRate).replace('.', de ? ',' : '.')}×` }
  box.append(button, range, time, speed)
  draw()
  return box
}

/* ---------- contact info ---------- */
const infos = new Map()
let infoKey = ''
function drawInfo() {
  const c = S.chat
  const id = `${S.account} ${c.id}`
  if (!infos.has(id)) {
    infos.set(id, null)
    get(url('info', { chat: c.id })).catch(() => ({ failed: true })).then(i => {
      infos.set(id, i)
      // A failed question may be asked again later.
      if (i.failed) setTimeout(() => infos.delete(id), 30000)
      if (S.info) drawPanels()
    })
  }
  const i = infos.get(id)
  const pictures = S.msgs.filter(m => m.media && m.mime?.startsWith('image/') && m.mime !== 'image/svg+xml')
  const key = JSON.stringify([id, i, S.blockArmed, c.pinned, c.muted, c.archived, nameOf(c), pictures.length])
  if (key === infoKey && $('info').children.length) return
  infoKey = key
  const phone = String(i?.phone || c.phone || (c.id.endsWith('@c.us') ? c.id.split('@')[0] : '')).replace(/\D/g, '')
  const hero = el('div', 'hero')
  hero.append(face(c, 'info'), el('h2', '', nameOf(c)), el('div', 'soft', c.isGroup ? (i?.members ? T.members(i.members.length) : T.group) : phone ? phoneText(phone) : ''))
  const parts = [bar(T.info, () => { S.info = false; drawPanels() }, matchMedia('(max-width: 1099px)').matches ? 'back' : 'close'), hero]
  const quick = el('div', 'quick')
  const tile = (text, name, run) => { const b = el('button', 'glass'); b.type = 'button'; b.append(icon(name), el('span', '', text)); b.onclick = run; quick.append(b) }
  tile(T.search, 'search', () => { S.info = false; drawPanels(); searchChat() })
  tile(c.muted ? T.unmute : T.mute, 'mute', () => changeChat(c, 'mute', !c.muted))
  parts.push(quick)
  if (i?.description) parts.push(group(T.description, [cell(i.description)]))
  parts.push(group(T.chat, [
    lead('pin', toggle(T.pinned, c.pinned === true, on => changeChat(c, 'pin', on))),
    lead('box', toggle(T.archivedOn, c.archived === true, on => changeChat(c, 'archive', on))),
  ], T.syncHint))
  if (!c.isGroup) {
    const rows = [i?.push && i.push !== nameOf(c) && cell(T.pushName, i.push), i?.blocked && cell(T.blocked), phone && action(T.copyNumber, () => copyText(`+${phone}`), 'act', 'copy')].filter(Boolean)
    if (rows.length) parts.push(group('', rows))
  }
  if (!c.isGroup && i && !i.failed) parts.push(group('', [action(i.blocked ? T.unblock : S.blockArmed ? T.blockSure : T.block, async () => {
    if (!i.blocked && !S.blockArmed) { S.blockArmed = true; setTimeout(() => { S.blockArmed = false; if (S.info) drawPanels() }, 5000); return drawPanels() }
    S.blockArmed = false
    try { await post(url('block'), { chat: c.id, on: !i.blocked }); i.blocked = !i.blocked } catch (e) { notice(e.message) }
    drawPanels()
  }, i.blocked ? 'act' : 'bad', 'block')]))
  if (!i) parts.push(el('p', 'hint', T.loading))
  if (i?.failed) parts.push(el('p', 'hint', T.noInfo))
  if (pictures.length) {
    const grid = el('div', 'grid')
    grid.append(...pictures.slice(0, 30).map(m => {
      const src = url('media', { chat: c.id, id: m.id })
      const b = el('button')
      b.type = 'button'
      b.append(Object.assign(new Image(), { src, alt: `${T.types.image}, ${dayText(m.time)}`, loading: 'lazy' }))
      b.onclick = () => viewPicture(src)
      return b
    }))
    parts.push(group(T.pictures, [grid], T.pictureHint))
  }
  if (i?.members) parts.push(group(T.members(i.members.length), i.members.map(m => {
    const name = m.name || (m.phone ? `+${m.phone}` : m.id.split('@')[0])
    const known = S.chats.find(x => sameChat(x, m.id))
    const row = known ? action(name, () => openChat(known), 'member', 'chevron') : cell(name, null, 'member')
    const f = el('span', 'face', initials(name))
    f.ariaHidden = 'true'
    if (!f.textContent) f.append(icon('user'))
    row.prepend(f)
    if (m.admin) row.querySelector('.label').after(el('span', 'value', T.admin))
    return row
  })))
  $('info').replaceChildren(...parts)
}

/** A picture over the whole page. */
function viewPicture(src) {
  const view = el('div')
  view.id = 'viewer'
  view.role = 'dialog'
  view.ariaModal = 'true'
  view.ariaLabel = T.types.image
  const back = document.activeElement
  const close = () => { view.remove(); document.removeEventListener('keydown', keys, true); back?.focus?.({ preventScroll: true }) }
  const keys = e => { if (e.key === 'Escape') { e.stopPropagation(); close() } else if (e.key === 'Tab') e.preventDefault() }
  const x = el('button', 'ib glass')
  x.type = 'button'
  x.ariaLabel = T.close
  x.append(icon('close'))
  view.onclick = close
  view.append(Object.assign(new Image(), { src, alt: T.types.image }), x)
  document.addEventListener('keydown', keys, true)
  document.body.append(view)
  x.focus()
}

/* ---------- voice messages ---------- */
let rec = null
function drawRecording() {
  $('recording').hidden = !rec
  for (const id of ['field', 'attach']) $(id).hidden = !!rec
  if (rec) $('camera').hidden = $('mic').hidden = $('send').hidden = true; else sendState()
  if (!rec) return
  const time = el('span', 'time')
  const show = () => { const s = Math.floor((Date.now() - rec.start) / 1000); time.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if (s >= 300) stopRecording(true) }
  const button = (label, name, run, cls) => { const b = el('button', cls); b.type = 'button'; b.ariaLabel = b.title = label; b.append(icon(name)); b.onclick = run; return b }
  $('recording').replaceChildren(button(T.discard, 'trash', () => stopRecording(false), 'in bad'), el('span', 'live'), el('span', 'label', T.recording), time, button(T.recSend, 'up', () => stopRecording(true), 'go'))
  show()
  rec.timer = setInterval(show, 500)
  $('recording').querySelector('.go').focus()
}
function stopRecording(use) {
  const r = rec
  if (!r) return
  rec = null
  clearInterval(r.timer)
  r.recorder.onstop = async () => {
    r.stream.getTracks().forEach(t => t.stop())
    if (use && r.parts.length) await sendVoice(new Blob(r.parts, { type: r.recorder.mimeType || 'audio/webm' }), r.account, r.chat)
  }
  r.recorder.stop()
  drawRecording()
}
async function sendVoice(blob, account, chat) {
  if (blob.size > 10 * 1024 * 1024) return notice(T.tooBig)
  const type = (blob.type || 'audio/webm').split(';')[0]
  deliver({ account, chat, text: '', file: { name: 'voice', type, data: await base64(blob), voice: true }, quote: null })
}
$('mic').onclick = async () => {
  const { account, chat } = S
  let stream
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }) } catch { notice(T.noMic); return $('audio').click() }
  const recorder = new MediaRecorder(stream)
  if (S.chat?.id !== chat.id || rec) return stream.getTracks().forEach(t => t.stop())
  rec = { recorder, stream, parts: [], start: Date.now(), account, chat: chat.id }
  const { parts } = rec
  recorder.ondataavailable = e => { if (e.data.size) parts.push(e.data) }
  recorder.start()
  drawRecording()
}
$('audio').onchange = () => { const f = $('audio').files[0]; $('audio').value = ''; if (f && S.chat) { notice(''); sendVoice(f, S.account, S.chat.id) } }

/* ---------- start ---------- */
applyLook()
drawChips()
tick()
setInterval(() => { if (!document.hidden) tick() }, 4000)
