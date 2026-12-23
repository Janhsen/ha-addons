const de = navigator.language.startsWith('de')
const T = de ? {
  starting: 'OpenWA startet …', send: 'Senden ist eingeschaltet.', nosend: 'Senden ist ausgeschaltet.',
  all: 'Alle Chats sind lesbar.', some: n => `Freigegebene Chats: ${n}.`, ok: 'Verbunden', off: 'Nicht verbunden',
  scan: 'WhatsApp → Einstellungen → Verknüpfte Geräte → Gerät hinzufügen, dann diesen Code scannen:',
  wait: 'Verbindung wird aufgebaut …', link: 'QR-Code anzeigen', unlink: 'Verknüpfung trennen',
  sure: 'Noch einmal tippen zum Trennen', lost: 'Keine Antwort von der App.',
} : {
  starting: 'OpenWA is starting …', send: 'Sending is on.', nosend: 'Sending is off.',
  all: 'All chats are readable.', some: n => `Allowed chats: ${n}.`, ok: 'Connected', off: 'Not connected',
  scan: 'WhatsApp → Settings → Linked devices → Link a device, then scan this code:',
  wait: 'Connecting …', link: 'Show QR code', unlink: 'Unlink', sure: 'Tap again to unlink',
  lost: 'The app does not answer.',
}
const el = (tag, text) => Object.assign(document.createElement(tag), { textContent: text ?? '' })
const post = path => fetch(path, { method: 'POST', headers: { 'X-Requested-With': 'openwa-page' } })
const armed = new Set()
let last = ''

async function refresh() {
  let s
  try { s = await (await fetch('status')).json() } catch { document.getElementById('info').textContent = T.lost; return }
  const key = JSON.stringify(s) + [...armed]
  if (key === last) return
  last = key
  document.getElementById('info').textContent = s.ready
    ? `${s.allow_send ? T.send : T.nosend} ${s.allowed_chats ? T.some(s.allowed_chats) : T.all}` : T.starting
  document.getElementById('accounts').replaceChildren(...(s.accounts ?? []).map(a => {
    const box = el('section')
    const busy = ['initializing', 'authenticating'].includes(a.status)
    box.append(el('h2', a.name), el('div', a.connected ? T.ok : busy ? T.wait : a.qr ? T.scan : T.off))
    if (a.qr) box.append(Object.assign(new Image(), { src: a.qr, alt: 'QR' }))
    if (a.error) box.append(el('div', a.error))
    const b = el('button', a.connected ? (armed.has(a.name) ? T.sure : T.unlink) : T.link)
    b.onclick = async () => {
      if (a.connected && !armed.has(a.name)) { armed.add(a.name); setTimeout(() => { armed.delete(a.name); refresh() }, 5000); return refresh() }
      armed.delete(a.name)
      b.disabled = true
      await post(`accounts/${a.name}/${a.connected ? 'unlink' : 'link'}`)
      refresh()
    }
    if (!a.qr && !busy) box.append(b)
    return box
  }))
}
refresh()
setInterval(refresh, 3000)
