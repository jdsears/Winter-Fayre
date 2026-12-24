// What the admin's script does, a function to each (admin.js starts them).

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

// Someone with something half typed is asked before they leave it. The
// form counts as changed only while it differs from how it arrived, or if
// it came back with something to put right.
export function startKeep(form, page) {
  // A file that has been chosen counts by its name.
  const now = () => new URLSearchParams([...new FormData(form)].map(([k, v]) => [k, String(v?.name ?? v)])).toString()
  const was = form.querySelector('.form-said') ? null : now()
  let going = false
  form.addEventListener('submit', () => { going = true })
  page.addEventListener('pageshow', () => { going = false })
  page.addEventListener('beforeunload', (e) => { if (!going && now() !== was) e.preventDefault() })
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

// A total that has just been typed is true today, until its day is
// changed by hand.
export function startTotals(boxes) {
  const [sum, day] = boxes.querySelectorAll('input')
  let chosen = false
  day.addEventListener('input', () => { chosen = true })
  sum.addEventListener('input', () => { if (!chosen) day.value = sum.value.trim() ? boxes.dataset.today : '' })
}
