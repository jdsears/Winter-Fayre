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
  const now = () => new URLSearchParams([...new FormData(form)].map(([k, v]) => [k, String(v)])).toString()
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

// A total that has just been typed is true today, until its day is
// changed by hand.
export function startTotals(boxes) {
  const [sum, day] = boxes.querySelectorAll('input')
  let chosen = false
  day.addEventListener('input', () => { chosen = true })
  sum.addEventListener('input', () => { if (!chosen) day.value = sum.value.trim() ? boxes.dataset.today : '' })
}
