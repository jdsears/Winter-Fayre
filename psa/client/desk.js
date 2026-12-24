// What the admin's script does, a function to each (admin.js starts them,
// and panel.js, for a form that is opened beside a page).

import { startWriting } from './writing.js'

// Whatever a screen has in it that is started, wherever it has been put.
//   root   what it is in
//   page   the window, or what stands for it
export function startParts(root, page) {
  const each = (selector, start) => { for (const el of root.querySelectorAll(selector)) start(el) }
  each('[data-secret]', startSecret)
  each('[data-find]', el => startFind(el, { doc: root, page }))
  each('[data-days]', startDays)
  each('[data-send]', el => startSend(el, page))
  each('[data-cut]', startCut)
  each('[data-today]', startTotals)
  each('.desk-form textarea:not([data-writing])', el => startGrow(el, page))
  each('.desk-form [data-line]', startLine)
  each('[data-writing]', el => startWriting(el, startBrought))
}
// The same for what has been brought into a page that is open already. The
// browser says nothing of coming back to that, so this gives a way to make
// it ready to be sent again.
export function startBrought(root) {
  const page = root.ownerDocument.defaultView
  const ready = []
  startParts(root, { createImageBitmap: file => page.createImageBitmap(file), CSS: page.CSS, addEventListener: (_, then) => ready.push(then) })
  return () => { for (const again of ready) again() }
}

// The key at the end of a link that was sent by email.
export const keyIn = (hash) => /^#([a-km-np-z2-9]{32})$/.exec(hash)?.[1] || null

// The page a link opens. The key is moved from the address into the form,
// so that all there is to do is press Sign in, and is taken out of the
// address, so that it is not left in the browser's history.
export function startEnter(form, { location, history }) {
  const key = keyIn(location.hash)
  if (!key) return
  history.replaceState(null, '', location.pathname)
  form.elements.link.value = key
  form.querySelector('[data-enter-box]').hidden = true
  form.querySelector('[data-enter-ready]').hidden = false
}

// A box for a password, with a button to see what has been typed in it. It
// is hidden again before it is sent, so that the browser takes it for a
// password, and offers to remember it, and does not list it with whatever
// else has been typed in boxes.
export function startSecret(box) {
  const [input, button] = [box.querySelector('input'), box.querySelector('button')]
  const show = (shown) => {
    input.type = shown ? 'text' : 'password'
    button.querySelector('span').textContent = shown ? 'Hide' : 'Show'
  }
  button.hidden = false
  button.addEventListener('click', () => { show(input.type === 'password'); input.focus() })
  input.form.addEventListener('submit', () => show(false))
}

// The menu, on a phone: it opens over the page and closes again without
// the page behind it moving, or a step being added to the browser's
// history. With no script Menu is a link to it, which does the same.
//   wide   whether the screen has room for the menu to be there always
export function startMenu(side, { doc, page, wide }) {
  const behind = [...doc.querySelectorAll('[data-behind]')]
  let from = null
  const show = (open) => {
    side.classList.toggle('side-open', open)
    doc.documentElement.classList.toggle('side-out', open)
    for (const el of behind) el.inert = open
  }
  const close = () => {
    if (!from) return
    show(false)
    from.focus({ preventScroll: true })
    from = null
  }
  for (const opener of doc.querySelectorAll('[data-side-open]')) {
    opener.addEventListener('click', (e) => {
      e.preventDefault()
      from = opener
      show(true)
      side.scrollTop = 0
      side.focus({ preventScroll: true })
    })
  }
  // Someone who came by the link is sent back by one.
  side.querySelector('[data-side-close]').addEventListener('click', (e) => { if (from) { e.preventDefault(); close() } })
  doc.addEventListener('keydown', (e) => { if (e.key === 'Escape') close() })
  wide.addEventListener('change', close)
  // Coming back to the page finds it closed.
  page.addEventListener('pageshow', close)
}

// Finding something in a long list: what has all the words that have been
// typed, in any order, and with or without its accents. The name of the
// part it is in, such as a year, is one of its words, and it may bring
// others that are not on the screen.
const plain = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').replace(/[\u2018\u2019]/g, "'").toLowerCase()
export function startFind(label, { doc, page }) {
  const input = label.querySelector('input')
  const none = doc.querySelector('[data-found]')
  const parts = [...doc.querySelectorAll('.desk-list')].map(part => ({ part, rows: [...part.querySelectorAll('.entry')].map(row => ({ row, says: plain(`${part.ariaLabel || ''} ${row.textContent} ${row.dataset.says || ''}`) })) }))
  const look = () => {
    const words = plain(input.value).split(/\s+/).filter(Boolean)
    let some = false
    for (const { part, rows } of parts) {
      let here = false
      for (const { row, says } of rows) {
        const is = words.every(w => says.includes(w))
        row.hidden = !is
        here ||= is
      }
      part.hidden = !here
      some ||= here
    }
    none.hidden = some
  }
  label.hidden = false
  input.addEventListener('input', look)
  // The browser may have kept what was typed.
  page.addEventListener('pageshow', look)
}

// How many it was on the day that is being pointed at, said between the
// first day and the last.
export function startDays(figure) {
  const said = figure.querySelector('[data-day]')
  const say = ({ target }) => { said.textContent = target.closest('.day')?.querySelector('title').textContent || '' }
  figure.addEventListener('pointermove', say)
  figure.addEventListener('pointerdown', say)
  figure.addEventListener('pointerleave', () => { said.textContent = '' })
}

// Whether a box holds something that it did not arrive with. That is what
// the page itself has in it, and not what was there when this began: when
// someone comes back with the Back button, the browser has put what they
// had typed in it by then.
export function isChanged(box) {
  if (box.type === 'checkbox' || box.type === 'radio') return box.checked !== box.defaultChecked
  if (box.type === 'file') return box.files.length > 0
  if (box.options) return box.selectedIndex !== Math.max(0, [...box.options].findIndex(o => o.defaultSelected))
  return typeof box.defaultValue === 'string' && box.value !== box.defaultValue
}

// Someone with something half typed is asked before they leave it. The
// form counts as changed only while it differs from how it arrived, or if
// it came back with something to put right.
export function startKeep(form, page) {
  const unsaved = Boolean(form.querySelector('.form-said'))
  let going = false
  form.addEventListener('submit', () => { going = true })
  page.addEventListener('pageshow', () => { going = false })
  page.addEventListener('beforeunload', (e) => { if (!going && (unsaved || [...form.elements].some(isChanged))) e.preventDefault() })
}

// A form that has been sent is not sent again by a second tap while the
// answer is on its way. Coming back to the page makes it ready again.
export function startOnce(doc, page) {
  const sent = new Set()
  doc.addEventListener('submit', (e) => {
    if (sent.has(e.target)) e.preventDefault()
    else sent.add(e.target)
  })
  page.addEventListener('pageshow', () => sent.clear())
}

// A photograph or a film that has been chosen: a photograph is shown, one
// too large to be taken is said to be before it is sent and not after,
// and while it is on its way the button says so, since that may take a
// while from the side of a pitch.
const MEGABYTE = 1024 * 1024
const WIDE = 640
export function startSend(form, page) {
  const input = form.querySelector('input[type="file"]')
  const shown = form.querySelector('[data-chosen]')
  const button = form.querySelector('[data-sending]')
  const most = Number(form.dataset.send)
  const said = button.textContent
  input.addEventListener('change', async () => {
    const file = input.files[0]
    const large = Boolean(file) && file.size > most * MEGABYTE
    input.setCustomValidity(large ? `That is ${Math.ceil(file.size / MEGABYTE)} MB, and the most is ${most}. Please choose a smaller copy of it.` : '')
    if (large) input.reportValidity()
    if (!shown) return
    shown.hidden = true
    if (!file || large) return
    try {
      const picture = await page.createImageBitmap(file)
      // Another may have been chosen by now.
      if (input.files[0] === file) {
        const small = Math.min(1, WIDE / picture.width)
        shown.width = Math.round(picture.width * small)
        shown.height = Math.round(picture.height * small)
        shown.getContext('2d').drawImage(picture, 0, 0, shown.width, shown.height)
        shown.hidden = false
      }
      picture.close()
    } catch { /* What it is that cannot be read is for the site to say. */ }
  })
  form.addEventListener('submit', () => { button.textContent = button.dataset.sending })
  page.addEventListener('pageshow', () => { button.textContent = said })
}

// Which part of a photograph is to stay in, shown as it is chosen.
const CUTS = { top: 'photo-top', bottom: 'photo-bottom', left: 'photo-left', right: 'photo-right' }
export function startCut(form) {
  const shot = form.querySelector('.shot-cut')
  form.addEventListener('change', ({ target }) => {
    if (target.name === 'focus') for (const [part, cls] of Object.entries(CUTS)) shot.classList.toggle(cls, target.value === part)
  })
}

// A box as tall as what is in it, in a browser that cannot be asked for
// that by its style.
export function startGrow(box, page) {
  if (page.CSS?.supports('field-sizing', 'content')) return
  const grow = () => {
    box.style.height = 'auto'
    // Nothing that is folded away has a height yet.
    box.style.height = box.scrollHeight ? `${box.scrollHeight + box.offsetHeight - box.clientHeight}px` : ''
  }
  for (const when of ['input', 'focus']) box.addEventListener(when, grow)
  grow()
}

// A line stays one line, however many it takes to show it.
export function startLine(box) {
  box.addEventListener('beforeinput', (e) => { if (['insertLineBreak', 'insertParagraph'].includes(e.inputType)) e.preventDefault() })
}

// A total that has just been typed is true today, until its day is
// changed by hand.
export function startTotals(boxes) {
  const [sum, day] = boxes.querySelectorAll('input')
  let chosen = false
  day.addEventListener('input', () => { chosen = true })
  sum.addEventListener('input', () => { if (!chosen) day.value = sum.value.trim() ? boxes.dataset.today : '' })
}
