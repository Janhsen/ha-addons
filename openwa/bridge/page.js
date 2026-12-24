const de = navigator.language.startsWith('de')
document.documentElement.lang = de ? 'de' : 'en'
const T = de ? {
  haMenu: 'Home', chats: 'Chats', tabSettings: 'Du', more: 'Mehr', allRead: n => `Alle als gelesen markieren (${n})`, archivedRow: 'Archiviert', photoTo: 'Foto aufnehmen für', openMap: 'In Karten öffnen', groups: 'Gruppen', drafts: 'Entwürfe',
  searchChat: 'Im Chat suchen', media: 'Bilder',
  photos: 'Fotos', document: 'Dokument', camera: 'Kamera', deleteMessage: 'Löschen', forAll: 'Für alle löschen', forMe: 'Für mich löschen', deleteHint: 'Das lässt sich nicht rückgängig machen.', play: 'Abspielen', pause: 'Pause', speed: 'Geschwindigkeit', position: 'Position',
  place: 'Standort', contact: 'Kontakt', poll: 'Abstimmung', tplShort: 'Vorlagen', locating: 'Standort wird gesucht …', noPlace: 'Der Standort ist hier nicht verfügbar. Bitte in den iPhone-Einstellungen für Home Assistant erlauben.', exact: m => `auf etwa ${m} m genau`, fromHa: t => `aus Home Assistant, Stand ${t}`, sendPlace: 'Diesen Standort senden', sendContact: n => (n ? `„${n}“ senden` : 'Kontakt auswählen'), question: 'Frage', option: n => `Antwort ${n}`, multiple: 'Mehrere Antworten erlauben', sendPoll: 'Abstimmung senden', voted: n => `${n} ${n === 1 ? 'Stimme' : 'Stimmen'}`, voteHint: 'Abstimmen geht nur am Handy.', here: 'Aktueller Standort',
  bubble: 'Eigene Sprechblasen', bubbles: ['Blau', 'Grün'], wallpaper: 'Chat-Hintergrund', wallpapers: ['Ohne', 'Blau', 'Grün', 'Sand'],
  newChat: 'Neuer Chat', number: 'Nummer mit Ländervorwahl, z. B. +49 …', open: 'Chat öffnen', notFound: 'Diese Nummer ist nicht bei WhatsApp.', badNumber: 'Bitte eine Nummer mit Ländervorwahl eingeben.', numberHint: 'WhatsApp wird erst beim Tippen auf „Chat öffnen“ gefragt.',
  forward: 'Weiterleiten', forwardTo: n => (n ? `An ${n} ${n === 1 ? 'Chat' : 'Chats'} senden` : 'Chats auswählen'), forwarded: 'Weitergeleitet.', forwardMax: 'Höchstens 5 Chats auf einmal.', forwardFailed: names => `Nicht weitergeleitet an: ${names}`,
  editMessage: 'Bearbeiten', editing: 'Bearbeiten: ', edited: 'bearbeitet', block: 'Kontakt blockieren', unblock: 'Blockierung aufheben', blockSure: 'Noch einmal tippen zum Blockieren',
  heading: 'Chats', info: 'Kontaktinfo', close: 'Schließen', account: 'Konto', look: 'Darstellung', theme: 'Farben', auto: 'System', light: 'Hell', dark: 'Dunkel', size: 'Schrift', sizes: ['Normal', 'Groß', 'Größer'],
  templates: 'Textvorlagen', newTemplate: 'Neue Vorlage', tplName: 'Name', tplText: 'Text', save: 'Speichern', cancel: 'Abbrechen', edit: 'Vorlagen bearbeiten', noTemplates: 'Noch keine Vorlagen.', del: 'Löschen',
  app: 'App', sending: 'Senden', on: 'erlaubt', no: 'aus', mediaRow: 'Bilder und Dateien', stored: 'werden gespeichert', notStored: 'werden nicht gespeichert', keep: 'Nachrichten behalten', forever: 'unbegrenzt', days: n => `${n} Tage`, appHint: 'Diese Werte ändert ein Administrator in der Konfiguration der App.',
  pin: 'Anheften', unpin: 'Lösen', archive: 'Archivieren', unarchive: 'Aus Archiv holen', archived: 'Archiv', mute: 'Stumm', unmute: 'Stumm aus', markUnread: 'Als ungelesen markieren', chatMenu: 'Chatmenü', chat: 'Chat', pinned: 'Angeheftet', archivedOn: 'Archiviert', syncHint: 'Gilt auch auf dem Handy.',
  members: n => `${n} Mitglieder`, admin: 'Admin', pictures: 'Bilder', pictureHint: 'Aus den geladenen Nachrichten.', copyNumber: 'Nummer kopieren', blocked: 'Blockiert', loading: 'Wird geladen …', noInfo: 'WhatsApp hat keine weiteren Angaben geliefert.', description: 'Beschreibung', pushName: 'Name bei WhatsApp',
  record: 'Sprachnachricht aufnehmen', discard: 'Verwerfen', recSend: 'Beenden und senden', recording: 'Aufnahme', noMic: 'Das Mikrofon ist hier nicht verfügbar. Du kannst stattdessen eine Audiodatei wählen.',
  all: 'Alle', readLong: 'Als gelesen markieren', unread: 'Ungelesen', noUnread: 'Alles gelesen.', fresh: 'Neue Nachrichten', copy: 'Kopieren', down: 'Zur neuesten Nachricht', draft: 'Entwurf: ', linked: 'Verknüpft als', retry: 'Nicht gesendet. Zum Wiederholen antippen.', unsure: 'Unklar, ob gesendet. Bitte am Handy prüfen. Antippen blendet aus.', menu: 'Nachrichtenmenü',
  attach: 'Bild oder Datei anhängen', reply: 'Antworten', remove: 'Entfernen', tooBig: 'Die Datei ist größer als 10 MB.', react: 'Reagieren mit', answerTo: 'Antwort auf: ', unreact: 'Reaktion entfernen',
  starting: 'OpenWA startet …', lost: 'Die App antwortet nicht.', search: 'Suchen', settings: 'Einstellungen',
  none: user => `Dem Benutzer „${user ?? '?'}“ ist kein Konto zugeordnet. Das legt die App-Option „Zugriff“ fest.`,
  pick: 'Wähle links einen Chat aus.', noChats: 'Noch keine Chats. Nach dem Koppeln kann das einige Minuten dauern.',
  noHits: 'Nichts gefunden.', inMessages: 'In Nachrichten', noMessages: 'Keine Nachrichten gespeichert.',
  older: 'Ältere anzeigen', write: 'Nachricht schreiben', send: 'Senden', sendOff: 'Senden ist in der App ausgeschaltet.',
  read: 'Gelesen', back: 'Zurück zur Liste', you: 'Du', group: 'Gruppe', failed: 'Nicht gesendet: ',
  today: 'Heute', yesterday: 'Gestern', ok: 'Verbunden', off: 'Nicht verbunden', offHint: 'Dieses Konto ist nicht verbunden. Öffne die Einstellungen.',
  wait: 'Verbindung wird aufgebaut …', link: 'QR-Code anzeigen', unlink: 'Verknüpfung trennen', sure: 'Noch einmal tippen zum Trennen',
  scan: 'Auf dem Handy: WhatsApp → Einstellungen → Verknüpfte Geräte → Gerät hinzufügen. Dann diesen Code scannen:',
  states: { sent: 'Gesendet', delivered: 'Zugestellt', read: 'Gelesen', pending: 'Wird gesendet …', failed: 'Nicht gesendet' },
  types: { image: 'Foto', video: 'Video', audio: 'Audio', voice: 'Sprachnachricht', document: 'Dokument', sticker: 'Sticker', location: 'Standort', contact: 'Kontakt', poll: 'Umfrage', call: 'Anruf', revoked: 'Gelöschte Nachricht' },
  other: 'Nur am Handy sichtbar', load: 'Datei laden',
} : {
  haMenu: 'Home', chats: 'Chats', tabSettings: 'You', more: 'More', allRead: n => `Mark all as read (${n})`, archivedRow: 'Archived', photoTo: 'Take a photo for', openMap: 'Open in maps', groups: 'Groups', drafts: 'Drafts',
  searchChat: 'Search in chat', media: 'Pictures',
  photos: 'Photos', document: 'Document', camera: 'Camera', deleteMessage: 'Delete', forAll: 'Delete for everyone', forMe: 'Delete for me', deleteHint: 'This cannot be undone.', play: 'Play', pause: 'Pause', speed: 'Speed', position: 'Position',
  place: 'Location', contact: 'Contact', poll: 'Poll', tplShort: 'Templates', locating: 'Looking for the position …', noPlace: 'The position is not available here. Please allow it for Home Assistant in the settings of the phone.', exact: m => `accurate to about ${m} m`, fromHa: t => `from Home Assistant, as of ${t}`, sendPlace: 'Send this location', sendContact: n => (n ? `Send "${n}"` : 'Select a contact'), question: 'Question', option: n => `Answer ${n}`, multiple: 'Allow several answers', sendPoll: 'Send poll', voted: n => `${n} ${n === 1 ? 'vote' : 'votes'}`, voteHint: 'Voting only works on the phone.', here: 'Current location',
  bubble: 'Own bubbles', bubbles: ['Blue', 'Green'], wallpaper: 'Chat background', wallpapers: ['None', 'Blue', 'Green', 'Sand'],
  newChat: 'New chat', number: 'Number with country code, e.g. +49 …', open: 'Open chat', notFound: 'This number is not on WhatsApp.', badNumber: 'Please enter a number with country code.', numberHint: 'WhatsApp is only asked when you tap "Open chat".',
  forward: 'Forward', forwardTo: n => (n ? `Send to ${n} ${n === 1 ? 'chat' : 'chats'}` : 'Select chats'), forwarded: 'Forwarded.', forwardMax: 'At most 5 chats at once.', forwardFailed: names => `Not forwarded to: ${names}`,
  editMessage: 'Edit', editing: 'Edit: ', edited: 'edited', block: 'Block contact', unblock: 'Unblock', blockSure: 'Tap again to block',
  heading: 'Chats', info: 'Contact info', close: 'Close', account: 'Account', look: 'Appearance', theme: 'Colours', auto: 'System', light: 'Light', dark: 'Dark', size: 'Text size', sizes: ['Normal', 'Large', 'Extra large'],
  templates: 'Text templates', newTemplate: 'New template', tplName: 'Name', tplText: 'Text', save: 'Save', cancel: 'Cancel', edit: 'Edit templates', noTemplates: 'No templates yet.', del: 'Delete',
  app: 'App', sending: 'Sending', on: 'allowed', no: 'off', mediaRow: 'Pictures and files', stored: 'are stored', notStored: 'are not stored', keep: 'Keep messages', forever: 'without limit', days: n => `${n} days`, appHint: 'An administrator changes these values in the configuration of the app.',
  pin: 'Pin', unpin: 'Unpin', archive: 'Archive', unarchive: 'Take out of the archive', archived: 'Archive', mute: 'Mute', unmute: 'Unmute', markUnread: 'Mark as unread', chatMenu: 'Chat menu', chat: 'Chat', pinned: 'Pinned', archivedOn: 'Archived', syncHint: 'Also applies on the phone.',
  members: n => `${n} members`, admin: 'Admin', pictures: 'Pictures', pictureHint: 'From the loaded messages.', copyNumber: 'Copy number', blocked: 'Blocked', loading: 'Loading …', noInfo: 'WhatsApp gave no further details.', description: 'Description', pushName: 'Name on WhatsApp',
  record: 'Record a voice message', discard: 'Discard', recSend: 'Stop and send', recording: 'Recording', noMic: 'The microphone is not available here. You can choose an audio file instead.',
  all: 'All', readLong: 'Mark as read', unread: 'Unread', noUnread: 'Everything is read.', fresh: 'New messages', copy: 'Copy', down: 'Jump to the latest message', draft: 'Draft: ', linked: 'Linked as', retry: 'Not sent. Tap to try again.', unsure: 'It is not clear whether this was sent. Please check on the phone. Tap to hide.', menu: 'Message menu',
  attach: 'Attach picture or file', reply: 'Reply', remove: 'Remove', tooBig: 'The file is larger than 10 MB.', react: 'React with', answerTo: 'Reply to: ', unreact: 'Remove reaction',
  starting: 'OpenWA is starting …', lost: 'The app does not answer.', search: 'Search', settings: 'Settings',
  none: user => `No account is assigned to the user "${user ?? '?'}". The app option "Access" sets this.`,
  pick: 'Select a chat on the left.', noChats: 'No chats yet. This can take some minutes after linking.',
  noHits: 'Nothing found.', inMessages: 'In messages', noMessages: 'No stored messages.',
  older: 'Show older', write: 'Write a message', send: 'Send', sendOff: 'Sending is switched off in the app.',
  read: 'Mark read', back: 'Back to the list', you: 'You', group: 'Group', failed: 'Not sent: ',
  today: 'Today', yesterday: 'Yesterday', ok: 'Connected', off: 'Not connected', offHint: 'This account is not connected. Open the settings.',
  wait: 'Connecting …', link: 'Show QR code', unlink: 'Unlink', sure: 'Tap again to unlink',
  scan: 'On the phone: WhatsApp → Settings → Linked devices → Link a device. Then scan this code:',
  states: { sent: 'Sent', delivered: 'Delivered', read: 'Read', pending: 'Sending …', failed: 'Not sent' },
  types: { image: 'Photo', video: 'Video', audio: 'Audio', voice: 'Voice message', document: 'Document', sticker: 'Sticker', location: 'Location', contact: 'Contact', poll: 'Poll', call: 'Call', revoked: 'Deleted message' },
  other: 'Only visible on the phone', load: 'Load file',
}
const $ = id => document.getElementById(id)
// All texts from WhatsApp are set as text, never as HTML.
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e }
const S = { status: null, account: null, chats: [], chat: null, msgs: [], total: 0, settings: false, armed: false, hits: null, file: null, quote: null, view: 'all', info: false, edit: null, touching: false, templates: [], divider: null, waiting: [], drafts: {} }

// Line icons, 24 px grid.
const ICONS = {
  bars: '<path stroke-width="4" d="M5 6.500h9M5 12h14M5 17.500h7"/>',
  dots: '<path stroke-width="2.800" d="M6 12h.01M12 12h.01M18 12h.01"/>', map: '<path d="M12 20.500s6.500-5.700 6.500-10.500a6.500 6.500 0 00-13 0c0 4.800 6.500 10.500 6.500 10.500z"/><circle cx="12" cy="10" r="2.300"/>',
  palette: '<circle cx="12" cy="12" r="8.300"/><path d="M12 3.700a8.300 8.300 0 010 16.600z" fill="currentColor"/>', letters: '<path d="M4 18L8.500 6.500 13 18M5.500 14.200h6M15 18l2.500-6.500L20 18M15.900 16h3.200"/>',
  video: '<rect x="3.500" y="7" width="11.500" height="10" rx="2.800"/><path d="M15 11l5.500-3v8L15 13"/>',
  play: '<path d="M8 5.500v13l10.500-6.500z" fill="currentColor"/>', pause: '<path d="M8.500 6v12M15.500 6v12" stroke-width="3.200"/>',
  home: '<path d="M4 11.2L12 4.5l8 6.7M6 9.8V18a1.5 1.5 0 001.5 1.5h9A1.5 1.5 0 0018 18V9.8"/><path d="M10 19.5V15a1 1 0 011-1h2a1 1 0 011 1v4.5"/>',
  chats: '<path d="M10.5 4.5c4 0 7 2.6 7 5.8s-3 5.8-7 5.8c-.8 0-1.600-.1-2.300-.3L4.500 17.300l1-3c-1.200-1-2-2.400-2-4 0-3.200 3-5.800 7-5.800z"/><path d="M19.500 11.300c.700.800 1 1.700 1 2.700 0 1.300-.600 2.400-1.600 3.300l.800 2.500-2.800-1.200c-.600.200-1.200.200-1.900.200-1.500 0-2.800-.500-3.800-1.200"/>',
  gear: '<circle cx="12" cy="12" r="6.300"/><circle cx="12" cy="12" r="2.300"/><path stroke-width="2.800" stroke-linecap="butt" d="M12 3v2.700M12 18.300V21M3 12h2.700M18.300 12H21M5.600 5.600l1.900 1.900M16.500 16.500l1.900 1.900M18.400 5.600l-1.900 1.900M7.500 16.500l-1.900 1.900"/>',
  camera: '<path d="M4 9.500A2 2 0 016 7.500h1.700l1.100-1.900a1.200 1.200 0 011-.600h4.400a1.200 1.200 0 011 .600l1.100 1.900H18a2 2 0 012 2V17a2 2 0 01-2 2H6a2 2 0 01-2-2z"/><circle cx="12" cy="12.800" r="3.300"/>',
  photo: '<rect x="4" y="5" width="16" height="14" rx="3"/><circle cx="9" cy="10" r="1.500"/><path d="M4.500 17l4.500-3.500 2.500 2 3.500-3.500 4.800 4.300"/>',
  file: '<path d="M7 3.800h6.500L18.500 9v9.200a2 2 0 01-2 2H7a1.500 1.500 0 01-1.500-1.500V5.300A1.500 1.500 0 017 3.800z"/><path d="M13.300 4v5h5"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', back: '<path d="M15 5l-7 7 7 7"/>', up: '<path d="M12 19V6M6 12l6-6 6 6"/>',
  down: '<path d="M5 9l7 7 7-7"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', checks: '<path d="M2.5 12.5L7 17l8-9.5M11 15l1.5 1.5L21.5 7.5"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>', reply: '<path d="M10 6l-6 6 6 6M4 12h9a7 7 0 017 7"/>',
  copy: '<rect x="8" y="8" width="11" height="11" rx="2.5"/><path d="M16 8V6.5A2.5 2.5 0 0013.5 4h-7A2.5 2.5 0 004 6.5v7A2.5 2.5 0 006.5 16H8"/>',
  tune: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  forward: '<path d="M14 6l6 6-6 6M20 12h-9a7 7 0 00-7 7"/>', block: '<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>',
  list: '<path d="M5 6h14M5 12h14M5 18h9"/>', mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21"/>',
  pin: '<path d="M9 4h6l-.8 5.2 3 2.8v1.5H6.8V12l3-2.8L9 4z"/><path d="M12 13.5V20"/>', box: '<path d="M4 5h16v4H4zM5.5 9v10h13V9M10 13h4"/>',
  mute: '<path d="M9.5 19a2.6 2.6 0 005 0M6.2 6.6A6 6 0 006 8.2c0 4.4-2 6.3-2 6.3h11.5M9 4.3A6 6 0 0118 9.4c0 1.9.4 3.3.9 4.3M3.5 3.5l17 17"/>',
  dot: '<circle cx="12" cy="12" r="5" fill="currentColor"/>', info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5"/><circle cx="12" cy="8" r=".7" fill="currentColor"/>',
  chevron: '<path d="M9 5l7 7-7 7"/>', edit: '<path d="M4 20h4L19 9a2.1 2.1 0 00-3-3L5 17z"/>', trash: '<path d="M5 7h14M10 7V4.5h4V7M7 7l.8 12.5h8.4L17 7"/>',
  user: '<circle cx="12" cy="8.5" r="3.6"/><path d="M5 19.5c.7-3.6 3.6-5.5 7-5.5s6.3 1.9 7 5.5"/>',
  users: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19c.5-3.2 2.9-5 5.5-5s5 1.8 5.5 5"/><path d="M16 5.5a3 3 0 010 6M17.5 14.2c1.7.6 2.8 2 3 4.8"/>',
}
// Only the fixed icons above are ever parsed as markup.
const icon = name => {
  const t = document.createElement('template')
  t.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`
  return t.content.firstChild
}
for (const [id, name] of [['new', 'plus'], ['more', 'dots'], ['cam', 'camera'], ['back', 'back'], ['read', 'check'], ['attach', 'plus'], ['camera', 'camera'], ['send', 'up'], ['down', 'down'], ['search', 'search'], ['mic', 'mic'], ['ha', 'home'], ['tab-chats', 'chats']]) $(id).prepend(icon(name))
for (const [id, text] of [['ha', T.haMenu], ['tab-chats', T.chats], ['gear', T.tabSettings]]) $(id).append(el('span', '', text))
$('tab-chats').append(Object.assign(el('b', 'badge'), { hidden: true }))
$('ha').title = 'Home Assistant'
$('more').ariaLabel = $('more').title = T.more
if (!matchMedia('(pointer: coarse)').matches) $('cam').hidden = true
$('cam').ariaLabel = $('cam').title = T.camera
$('mini').textContent = T.chats
$('camera').ariaLabel = $('camera').title = T.camera
$('down').ariaLabel = $('down').title = T.down

$('q').placeholder = $('q').ariaLabel = T.search
$('text').ariaLabel = T.write
$('send').ariaLabel = $('send').title = T.send
$('heading').textContent = T.heading
$('read').ariaLabel = $('read').title = T.readLong
$('back').ariaLabel = T.back
$('attach').ariaLabel = $('attach').title = T.attach
$('empty').textContent = T.pick
$('new').ariaLabel = $('new').title = T.newChat
$('mic').ariaLabel = $('mic').title = T.record

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const phone = () => matchMedia('(max-width: 700px)').matches
/** A page comes in from the side, as in iOS. */
function slide(node, from) {
  if (!calm() && phone()) node.animate([{ translate: `${from * 100}% 0` }, { translate: '0 0' }], { duration: 380, easing: 'cubic-bezier(.32,.72,0,1)' })
}

/* With an open keyboard the page takes exactly the visible part. Browsers differ: some only cover the page and push it up,
   the iPhone app of Home Assistant makes the frame smaller and still reports the keyboard once more. */
{
  let outer = window
  try { if (parent !== window && parent.visualViewport) outer = parent } catch { /* other origin */ }
  const view = outer.visualViewport
  const style = document.body.style
  let full = 0, across = 0, later = 0
  const frame = () => (outer === window ? { top: 0, height: innerHeight, width: innerWidth } : window.frameElement.getBoundingClientRect())
  const fit = settled => {
    const f = frame()
    if (f.width !== across) { across = f.width; full = 0 }
    full = Math.max(full, f.height)
    if (view.scale > 1.05) return
    // Less than this never stays free above a keyboard: then its height has been taken off twice.
    const twice = view.height < 240
    const high = Math.round(Math.min(f.height, twice ? view.offsetTop + view.height : view.height))
    const keys = full - high > 120
    // Only if the browser insists on pushing the page up, the page follows.
    const pushed = keys && settled && !twice ? Math.round(view.offsetTop - f.top) : 0
    document.body.classList.toggle('keys', keys)
    style.setProperty('--from', pushed > 20 ? `${pushed}px` : '0px')
    style.setProperty('--high', keys && high < f.height ? `${high}px` : '100%')
    clearTimeout(later)
    if (keys && !settled) {
      if (view.offsetTop - f.top > 1) outer.scrollTo(0, 0)
      later = setTimeout(() => fit(true), 350)
    }
  }
  if (view) {
    for (const name of ['resize', 'scroll']) view.addEventListener(name, () => fit(false))
    addEventListener('resize', () => fit(false))
    fit(false)
  }
}
// Pulling the messages down closes the keyboard, as in other chat apps.
{
  let from = null
  $('messages').addEventListener('touchstart', e => { from = document.activeElement === $('text') ? e.touches[0].clientY : null }, { passive: true })
  $('messages').addEventListener('touchmove', e => { if (from != null && e.touches[0].clientY - from > 40) { from = null; $('text').blur() } }, { passive: true })
}

/* Inside Home Assistant (2026.10 or newer): on narrow screens its title bar goes away, the button "ha" opens its menu.
   Home Assistant sends the safe area; the browser's own value would count the space above the frame twice. */
if (parent !== window) {
  const css = document.documentElement.style
  const ask = kioskMode => parent.postMessage({ type: 'home-assistant/subscribe-properties', handleSafeArea: true, kioskMode }, '*')
  let narrow = false, insets = {}, tries = 0
  const top = () => { try { return window.frameElement.getBoundingClientRect().top } catch { return 0 } }
  // With a title bar above the frame the upper space is already used.
  const area = () => {
    for (const side of ['top', 'right', 'bottom', 'left']) css.setProperty(`--sa${side[0]}`, /^[\d.]+px$/.test(insets[side] ?? '') && !(side === 'top' && top() > 0) ? insets[side] : '0px')
  }
  // Home Assistant brings the title bar back after a while in the background, so this is checked again and again.
  const hideBar = () => {
    area()
    if (document.hidden || !narrow) return
    if (top() <= 0) { tries = 0; return }
    if (tries++ > 4) return
    parent.postMessage({ type: 'home-assistant/unsubscribe-properties' }, '*')
    ask(true)
  }
  area()
  addEventListener('message', e => {
    if (e.source !== parent || e.data?.type !== 'home-assistant/properties') return
    const before = narrow
    narrow = e.data.narrow === true
    insets = e.data.safeAreaInsets ?? {}
    $('ha').hidden = !narrow
    if (narrow !== before) {
      tries = 0
      if (!narrow) parent.postMessage({ type: 'home-assistant/unsubscribe-properties' }, '*')
      ask(narrow)
    }
    area()
  })
  ask(false)
  addEventListener('resize', area)
  for (const [target, name] of [[document, 'visibilitychange'], [window, 'pageshow'], [window, 'focus']]) target.addEventListener(name, () => { tries = 0; setTimeout(hideBar, 300) })
  setInterval(hideBar, 1500)
  $('ha').onclick = () => parent.postMessage({ type: 'home-assistant/toggle-menu' }, '*')
}

async function get(path) {
  const r = await fetch(path)
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? r.status)
  return r.json()
}
async function post(path, body) {
  const r = await fetch(path, { method: 'POST', headers: { 'X-Requested-With': 'openwa-page', 'Content-Type': 'application/json' }, body: JSON.stringify(body ?? {}) })
  // Without a clear answer a message may have been sent all the same.
  if (!r.ok) throw Object.assign(new Error((await r.json().catch(() => ({}))).error ?? r.status), { refused: r.status < 500 || r.status === 503 })
  return r.json().catch(() => ({}))
}
const url = (action, query) => `accounts/${S.account}/${action}${query ? '?' + new URLSearchParams(query) : ''}`
const current = () => S.status?.accounts.find(a => a.name === S.account)
/** Country code and network apart, for numbers whose pattern is certain. */
const phoneText = p => '+' + String(p).replace(/\D/g, '').replace(/^(49)(1[567]\d)(\d+)$/, '$1 $2 $3').replace(/^(1)(\d{3})(\d{3})(\d{4})$/, '$1 $2 $3 $4')
const nameOf = c => c.name || (c.phone ? phoneText(c.phone) : c.id.endsWith('@c.us') ? phoneText(c.id.split('@')[0]) : c.id.split('@')[0])
// One person can have two ids, see mergeChats in lib.mjs.
const sameChat = (c, id) => c.id === id || !!c.aliases?.includes(id)
const date = t => new Date(t * 1000)
const dayText = t => {
  const midnight = new Date().setHours(0, 0, 0, 0)
  if (t * 1000 >= midnight) return T.today
  if (t * 1000 >= midnight - 86400000) return T.yesterday
  return date(t).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
}
const clock = t => date(t).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
const shortTime = t => !t ? '' : dayText(t) === T.today ? clock(t) : dayText(t) === T.yesterday ? T.yesterday : t * 1000 > new Date().setHours(0, 0, 0, 0) - 6 * 86400000 ? date(t).toLocaleDateString(undefined, { weekday: 'long' }) : date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'numeric', year: '2-digit' })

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

// The nodes are kept, so that redrawing the list does not load the pictures again.
const faces = new Map()
const initials = name => (/^\+?\d/.test(name) ? '' : name.split(/\s+/).map(w => [...w].find(c => /\p{L}/u.test(c)) ?? '').join('').slice(0, 2).toUpperCase())
function face(c, place) {
  const id = `${place} ${S.account} ${c.id}`
  if (!faces.has(id)) {
    const box = el('span', 'face', initials(nameOf(c)))
    if (!box.textContent) box.append(icon(c.id.endsWith('@g.us') ? 'users' : 'user'))
    box.ariaHidden = 'true'
    const img = Object.assign(new Image(), { alt: '', loading: 'lazy', src: url('picture', { chat: c.id }) })
    // Without a picture the initials stay; a later try may find one.
    img.onerror = () => { img.remove(); setTimeout(() => faces.delete(id), 600000) }
    box.append(img)
    faces.set(id, box)
  }
  return faces.get(id)
}

/** One or two ticks, blue when read. */
function tickOf(status) {
  const i = el('span', status === 'read' ? 'state-tick seen' : 'state-tick')
  i.role = 'img'
  i.ariaLabel = i.title = T.states[status]
  i.append(icon({ sent: 'check', delivered: 'checks', read: 'checks', pending: 'clock' }[status] ?? 'clock'))
  return i
}

function chatButton(c, last, time) {
  const unread = c.unreadCount > 0 && last == null
  const b = el('button', unread ? 'chat unread' : 'chat')
  b.ariaCurrent = String(c.id === S.chat?.id)
  const preview = el('span', 'preview')
  const draft = S.drafts[c.id]
  if (last != null) preview.append(last)
  else if (draft && c.id !== S.chat?.id) preview.append(el('span', 'draft', T.draft), draft)
  else {
    const kind = c.lastMessageType
    if (c.last?.out && T.states[c.last.status]) preview.append(tickOf(c.last.status))
    if (c.isGroup && (c.last?.out || c.last?.author)) preview.append(`${c.last.out ? T.you : c.last.author}: `)
    const sign = { image: 'camera', video: 'video', voice: 'mic', audio: 'mic', document: 'file', location: 'map', contact: 'user' }[kind]
    if (sign) preview.append(icon(sign))
    preview.append(c.lastMessage || (T.types[kind] ?? (kind ? T.other : '')))
  }
  const marks = el('span', 'marks')
  if (last == null) for (const [on, name, label] of [[c.muted, 'mute', T.mute], [c.pinned, 'pin', T.pinned]]) if (on) { const i = icon(name); i.role = 'img'; i.ariaLabel = label; marks.append(i) }
  if (unread) marks.append(el('span', 'count', c.unreadCount))
  b.append(face(c, last == null ? 'list' : `hit${time}`), el('span', 'name', nameOf(c)), el('span', 'when', shortTime(time ?? c.timestamp)), preview, marks)
  b.onclick = () => openChat(c)
  if (last != null) return b
  const row = el('div', 'swipe')
  row.append(actionLabel('right', c.pinned ? T.unpin : T.pin, 'pin'), actionLabel('left', c.archived ? T.unarchive : T.archive, 'box'), b)
  swipeable(b, { right: () => changeChat(c, 'pin', !c.pinned), left: () => changeChat(c, 'archive', !c.archived), hold: () => chatMenu(c, b), max: 136 })
  b.oncontextmenu = e => { e.preventDefault(); chatMenu(c, b) }
  return row
}

const hasDraft = c => !!S.drafts[c.id] && c.id !== S.chat?.id
/** The own picture in the bar, as long as the account does not change. */
function drawSelf() {
  const a = current(), key = `${a.name} ${a.phone}`
  if ($('gear').dataset.key === key) return
  $('gear').dataset.key = key
  $('gear').querySelector('.face')?.remove()
  $('gear').prepend(face(ownChat(a), 'bar'))
}

function drawChips() {
  const chips = [[T.all, 'all'], [T.unread, 'unread', S.chats.filter(c => !c.archived && c.unreadCount > 0).length], [T.groups, 'groups']]
  if (S.chats.some(hasDraft) || S.view === 'drafts') chips.push([T.drafts, 'drafts'])
  if (S.view === 'archive') chips.push([T.archivedRow, 'archive'])
  $('chips').replaceChildren(...chips.map(([text, value, n]) => {
    const b = el('button', 'chip', n ? `${text} ${n}` : text)
    b.type = 'button'
    b.ariaPressed = String(S.view === value)
    b.onclick = () => { S.view = value; drawChats() }
    return b
  }))
}

function drawChats() {
  // A redraw would take the row away from under the finger.
  if (S.touching) return
  drawChips()
  const unread = S.chats.filter(c => !c.archived && c.unreadCount > 0).length
  const badge = $('tab-chats').querySelector('.badge')
  badge.hidden = !unread
  badge.textContent = unread
  const q = $('q').value.trim().toLowerCase()
  const shown = c => q ? nameOf(c).toLowerCase().includes(q) : S.view === 'archive' ? c.archived : !c.archived && { all: true, unread: c.unreadCount > 0, groups: c.isGroup, drafts: hasDraft(c) }[S.view]
  const rows = S.chats.filter(shown).sort((a, b) => (b.pinned - a.pinned) || (b.timestamp - a.timestamp)).map(c => chatButton(c))
  const stored = S.chats.filter(c => c.archived)
  if (!q && S.view === 'all' && stored.length) {
    const b = el('button', 'chat stored')
    b.type = 'button'
    b.append(icon('box'), el('span', 'name', T.archivedRow), el('span', 'when', stored.length))
    b.onclick = () => { S.view = 'archive'; drawChats(); $('scroll').scrollTop = 0 }
    rows.unshift(b)
  }
  if (q && S.hits?.length) {
    rows.push(el('h2', 'divider', T.inMessages))
    rows.push(...S.hits.map(h => chatButton(S.chats.find(c => sameChat(c, h.chat)) ?? { id: h.chat }, h.text, h.time)))
  }
  if (!rows.length) rows.push(el('div', 'hint', q ? T.noHits : S.view === 'unread' && S.chats.length ? T.noUnread : S.chats.length ? T.noHits : T.noChats))
  $('chats').replaceChildren(...rows)
}

function media(m) {
  if (!m.media) return null
  const src = url('media', { chat: S.chat.id, id: m.id })
  const kind = m.mime?.split('/')[0]
  const open = i => { i.onclick = e => { e.stopPropagation(); viewPicture(src) }; return i }
  if (kind === 'image' && m.mime !== 'image/svg+xml') return open(Object.assign(new Image(), { src, alt: T.types.image, loading: 'lazy' }))
  if (kind === 'audio') return player(src)
  if (kind === 'video') return Object.assign(el(kind), { src, controls: true, preload: 'none' })
  return Object.assign(el('a', '', m.file ?? T.load), { href: src, download: m.file ?? '' })
}

/** Shows what goes out with the next message: the quoted message and the file. */
function drawDraft() {
  const box = $('messages'), atEnd = box.scrollHeight - box.scrollTop - box.clientHeight < 80
  const rows = []
  const add = (node, clear) => {
    const x = el('button', 'ib')
    x.append(icon('close'))
    x.type = 'button'
    x.ariaLabel = T.remove
    x.onclick = () => { clear(); drawDraft() }
    const row = el('div', 'item')
    row.append(node, x)
    rows.push(row)
  }
  if (S.edit) add(el('span', 'name', T.editing + S.edit.text), () => { S.edit = null; $('text').value = ''; $('text').oninput() })
  if (S.quote) add(el('span', 'name', T.answerTo + (S.quote.text || T.types[S.quote.type] || T.other)), () => { S.quote = null })
  if (S.file) add(S.file.type.startsWith('image/') ? Object.assign(new Image(), { src: `data:${S.file.type};base64,${S.file.data}`, alt: S.file.name }) : el('span', 'name', S.file.name), () => { S.file = null })
  $('draft').replaceChildren(...rows)
  $('draft').hidden = !rows.length
  if (atEnd) box.scrollTop = box.scrollHeight
  sendState()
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

/** A shared location opens the map app of the device. Nothing is loaded from a map service. */
function placeCard(m) {
  const name = m.place.name || T.types.location
  const a = Object.assign(el('a', 'bubble place'), { href: `https://maps.apple.com/?ll=${m.place.lat},${m.place.lon}&q=${encodeURIComponent(name)}`, target: '_blank', rel: 'noopener noreferrer' })
  const text = el('span', '', name)
  text.append(el('span', 'soft', T.openMap))
  a.append(icon('map'), text, meta(m))
  return a
}

/** A poll with the votes that arrived while the app was running. */
function pollCard(m, above) {
  const box = el('div', 'bubble poll')
  box.append(...above, el('div', 'ask', m.poll.name))
  const all = m.votes?.length ?? 0
  for (const o of m.poll.options) {
    const n = m.votes?.filter(v => v.includes(o)).length ?? 0
    const line = el('div', 'answer', o)
    line.append(el('span', '', n || ''))
    line.style.setProperty('--part', `${all ? n / all * 100 : 0}%`)
    box.append(line)
  }
  box.append(el('div', 'small', `${all ? T.voted(all) + ' · ' : ''}${T.voteHint}`), meta(m))
  return box
}

/** Time and state, inside the bubble. */
function meta(m) {
  const box = el('div', 'meta', (m.edited ? `${T.edited} · ` : '') + clock(m.time))
  if (m.out && m.status === 'failed') { box.classList.add('bad'); box.append(T.states.failed) } else if (m.out && T.states[m.status]) box.append(tickOf(m.status))
  return box
}

/** A message that is on its way or was refused. */
function waitingRow(w) {
  const row = el('div', `row out first ends${w.state ? '' : ' pending'}`)
  if (w.quote) row.append(el('div', 'quote', w.quote.text || T.other))
  if (w.file?.type.startsWith('image/')) row.append(Object.assign(new Image(), { className: 'file', src: `data:${w.file.type};base64,${w.file.data}`, alt: T.types.image }))
  if (w.file?.voice) row.append(el('div', 'bubble note', T.types.voice))
  else if (w.text || !w.file?.type.startsWith('image/')) {
    const b = el('div', 'bubble')
    b.append(textNode(w.text || w.file.name))
    row.append(b)
  }
  if (!w.state) { const i = el('div', 'meta', T.states.pending); i.append(icon('clock')); row.append(i); return row }
  const b = el('button', 'meta bad', w.state === 'refused' ? T.retry : T.unsure)
  b.type = 'button'
  b.onclick = () => { S.waiting = S.waiting.filter(x => x !== w); drawMessages(true); if (w.state === 'refused') deliver(w) }
  row.append(b)
  return row
}

let known = new Set()
function drawMessages(stick) {
  if (S.touching || document.querySelector('.player.on') && !stick) { shown = ''; return }
  const box = $('messages')
  const old = box.scrollHeight - box.scrollTop
  const atEnd = old - box.clientHeight < 80
  const nodes = []
  if (S.msgs.length < S.total) {
    const b = el('button', 'more', T.older)
    b.onclick = () => { b.disabled = true; loadMessages(S.msgs.length) }
    nodes.push(b)
  }
  const list = [...S.msgs].reverse()
  // Messages of one person within two minutes belong together.
  const joined = (a, b) => a && b && b.time - a.time < 120 && dayText(a.time) === dayText(b.time) && a.out === b.out && a.author === b.author
  list.forEach((m, i) => {
    const [before, after] = [list[i - 1], list[i + 1]]
    if (!before || dayText(before.time) !== dayText(m.time)) nodes.push(el('div', 'day', dayText(m.time)))
    if (m.id === S.divider) nodes.push(el('div', 'new', T.fresh))
    const group = S.chat.isGroup && !m.out
    const row = el('div', `row${m.out ? ' out' : ''}${group ? ' group' : ''}${joined(before, m) ? '' : ' first'}${joined(m, after) ? '' : ' ends'}${known.size && !known.has(m.id) && !m.out ? ' fresh' : ''}`)
    if (group && !joined(m, after)) { const f = el('span', 'face', initials(m.author ?? '')); f.ariaHidden = 'true'; if (!f.textContent) f.append(icon('user')); row.append(f) }
    // The writer and the quoted message belong to the bubble, or stand above a picture.
    const above = []
    if (group && m.author && !joined(before, m)) { const a = el('div', 'author', m.author); a.dataset.colour = [...m.author].reduce((n, x) => n + x.codePointAt(0), 0) % 6; above.push(a) }
    if (m.quote != null) above.push(el('div', 'quote', m.quote || T.other))
    const file = media(m)
    if (file) { file.classList.add('file'); row.append(file) }
    if (m.text && !m.poll) {
      const big = !file && emoji.test(m.text)
      const bubble = el('div', big ? 'big' : 'bubble')
      if (!big && !file) bubble.append(...above)
      else row.prepend(...above)
      bubble.append(textNode(m.text))
      if (!big) bubble.append(meta(m))
      row.append(bubble)
      if (big) row.append(meta(m))
    } else if (m.place) row.append(placeCard(m))
    else if (m.poll) row.append(pollCard(m, above))
    else if (!file) {
      const bubble = el('div', 'bubble')
      bubble.append(...above, el('span', 'note', T.types[m.type] ?? T.other), meta(m))
      row.append(bubble)
    } else {
      row.prepend(...above)
      const t = meta(m)
      if (file.matches('img, video')) t.classList.add('over')
      row.append(t)
    }
    if (m.reactions.length) {
      row.classList.add('reacted')
      const n = m.reactions.length
      row.append(el('div', 'reactions', [...new Set(m.reactions)].join('') + (n > 1 ? ` ${n}` : '')))
    }
    row.tabIndex = 0
    row.dataset.id = m.id
    if (file?.matches('img, video') && S.status.allow_send) {
      const f = el('button', 'pass')
      f.type = 'button'
      f.ariaLabel = f.title = T.forward
      f.append(icon('forward'))
      f.onclick = e => { e.stopPropagation(); forwardMessage(m) }
      row.append(f)
    }
    if (S.status.allow_send) swipeable(row, { right: () => reply(m), max: 64 })
    row.onclick = e => { if (!e.target.closest('a, video, audio, .player') && !getSelection().toString()) messageMenu(m, row) }
    row.onkeydown = e => { if (e.key === 'Enter' && e.target === row) messageMenu(m, row) }
    nodes.push(row)
  })
  const waiting = S.waiting.filter(w => w.account === S.account && w.chat === S.chat.id)
  nodes.push(...waiting.map(waitingRow))
  known = new Set(list.map(m => m.id))
  if (!S.msgs.length && !waiting.length) nodes.push(el('div', 'day', T.noMessages))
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
  if (S.unreadAtOpen) { S.divider = S.msgs.filter(m => !m.out)[S.unreadAtOpen - 1]?.id ?? null; S.unreadAtOpen = 0 }
  const key = chat.id + S.total + JSON.stringify(S.msgs)
  if (key !== shown || stick) { shown = key; drawMessages(stick) }
}

function openChat(c) {
  if (S.chat) S.drafts[S.chat.id] = S.edit ? '' : $('text').value
  stopRecording(false)
  S.chat = c
  S.settings = S.info = false
  S.divider = null
  S.unreadAtOpen = c?.unreadCount ?? 0
  known = new Set()
  S.file = S.quote = S.edit = null
  drawDraft()
  S.msgs = []
  S.total = 0
  drawPanels()
  if (c) slide($('thread'), 1)
  $('text').value = (c && S.drafts[c.id]) ?? ''
  $('text').oninput()
  if (!c) return drawChats()
  $('title').textContent = nameOf(c)
  $('sub').textContent = c.isGroup ? T.group : ''
  $('sub').hidden = !$('sub').textContent
  $('face').replaceChildren(face(c, 'head'))
  $('read').hidden = !(c.unreadCount > 0)
  $('messages').replaceChildren()
  $('text').disabled = $('attach').disabled = $('camera').disabled = !S.status.allow_send
  $('text').placeholder = S.status.allow_send ? '' : T.sendOff
  drawChats()
  loadMessages(0, true)
}

function choose(name) {
  if (S.account === name) return
  const { settings } = S
  S.account = name
  S.chats = []
  S.hits = null
  $('q').value = ''
  S.drafts = {}
  openChat(null)
  Object.assign(S, { settings, drafts: {} })
  drawPanels()
  try { localStorage.setItem('openwa-account', name) } catch { /* not available */ }
  drawTabs()
  drawChats()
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
    drawSelf()
    drawPanels()
    notice(current().connected || S.settings ? '' : T.offHint)
    if (S.settings) return
    const list = await get(url('chats'))
    if (S.account !== account) return
    S.chats = list
    if (S.loadedFor !== account) { S.loadedFor = account; S.templates = await get(url('templates')).catch(() => []) }
    const c = S.chat && list.find(c => sameChat(c, S.chat.id))
    if (c) { S.chat = c; $('read').hidden = !(c.unreadCount > 0) }
    $('cam').disabled = !S.status.allow_send
    drawChats()
    if (S.chat) await loadMessages()
  } catch { notice(T.lost) } finally { busy = false }
}

/** An empty field offers templates and the microphone, text or a file turns them into the send button. */
function sendState() {
  const can = !!S.status?.allow_send, full = !!($('text').value.trim() || S.file)
  $('send').disabled = !can || !full
  $('mic').hidden = !can || full || !!S.edit
  $('send').hidden = !$('mic').hidden
  $('camera').hidden = !can || full || !!S.edit || !matchMedia('(pointer: coarse)').matches
}
const openTab = name => { S.settings = name === 'settings'; S.info = false; drawPanels(); tick() }
$('gear').onclick = () => openTab('settings')
$('tab-chats').onclick = () => { if (!S.settings) $('scroll').scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' }); openTab('chats') }
// The keyboard stays open when a button of the bar is tapped.
$('compose').onmousedown = e => { if (e.target.closest('button')) e.preventDefault() }
// The messages run under the glass bar, so their lower space follows its height.
let width = 0, atEnd = true
const grow = () => { $('text').style.height = 'auto'; $('text').style.height = $('text').scrollHeight + 'px' }
const sized = new ResizeObserver(() => {
  const m = $('messages')
  if (width !== $('compose').clientWidth) { width = $('compose').clientWidth; grow() }
  $('thread').style.setProperty('--foot', `${$('compose').offsetHeight}px`)
  // Also when the keyboard opens the last message stays in view.
  if (atEnd) m.scrollTop = m.scrollHeight
})
sized.observe($('compose'))
sized.observe($('messages'))
$('scroll').onscroll = () => $('list').classList.toggle('scrolled', $('scroll').scrollTop > 40)
$('down').onclick = () => $('messages').scrollTo({ top: $('messages').scrollHeight, behavior: calm() ? 'auto' : 'smooth' })
$('messages').onscroll = () => { const m = $('messages'), rest = m.scrollHeight - m.scrollTop - m.clientHeight; atEnd = rest < 80; $('down').hidden = rest < 240 }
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
$('camera').onclick = () => $('shot').click()
const pickFile = f => takeFile(f).catch(e => notice(T.failed + e.message))
for (const id of ['file', 'photo', 'shot']) $(id).onchange = () => { const f = $(id).files[0]; $(id).value = ''; if (f) pickFile(f) }
$('text').onpaste = e => { const f = e.clipboardData.files[0]; if (f) { e.preventDefault(); pickFile(f) } }
$('text').oninput = () => { sendState(); grow() }
$('text').onkeydown = e => {
  // On a touch keyboard Enter makes a new line.
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(pointer: fine)').matches) { e.preventDefault(); $('compose').requestSubmit() }
}
/** Shows the message at once and sends it. Nothing is ever sent again without a tap. */
async function deliver(w) {
  w.state = null
  S.waiting.push(w)
  if (S.chat?.id === w.chat) drawMessages(true)
  try {
    await post(`accounts/${w.account}/send`, { chat: w.chat, text: w.text, quote: w.quote?.id, file: w.file })
    await new Promise(done => setTimeout(done, 600))
    S.waiting = S.waiting.filter(x => x !== w)
    if (S.chat?.id === w.chat) await loadMessages(0, true)
  } catch (e) {
    w.state = e.refused ? 'refused' : 'unsure'
    notice(e.refused ? T.failed + e.message : '')
    if (S.chat?.id === w.chat) drawMessages(true)
  }
}
$('compose').onsubmit = e => {
  e.preventDefault()
  const text = $('text').value.trim()
  const { chat, file, quote, edit } = S
  if ($('send').disabled || (!text && !file)) return
  if (edit) return changeText(edit, text)
  S.file = S.quote = null
  $('text').value = ''
  $('text').oninput()
  drawDraft()
  notice('')
  deliver({ account: S.account, chat: chat.id, text, file, quote })
}
