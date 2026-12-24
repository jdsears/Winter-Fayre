// The admin's script (desk.js), with stand-ins for the few parts of a page
// that each piece of it touches. npm run check tries it in a real browser.

import { test, expect } from 'vitest'
import { keyIn, startCut, startDays, startEnter, startFind, startKeep, startLine, startMenu, startOnce, startSecret, startSend, startTotals } from './desk.js'

const KEY = 'abcdefghijkmnpqrstuvwxyz23456789'

test('a key is read from the end of a link, and nothing else is', () => {
  expect(keyIn(`#${KEY}`)).toBe(KEY)
  for (const other of ['', '#', KEY, `#${KEY}2`, `#${KEY.slice(1)}`, `#${KEY.toUpperCase()}`, '#words', `#${'l'.repeat(32)}`]) expect(keyIn(other)).toBe(null)
})

// The page a link opens, with this at the end of its address.
function enter(hash) {
  const parts = { '[data-enter-box]': { hidden: false }, '[data-enter-ready]': { hidden: true } }
  const link = { value: '' }
  const moved = []
  startEnter({ elements: { link }, querySelector: what => parts[what] }, { location: { hash, pathname: '/admin/enter' }, history: { replaceState: (...to) => moved.push(to[2]) } })
  return { typed: link.value, box: !parts['[data-enter-box]'].hidden, ready: !parts['[data-enter-ready]'].hidden, moved }
}

test('the page a link opens is ready to press, and its key is taken out of the address', () => {
  expect(enter(`#${KEY}`)).toEqual({ typed: KEY, box: false, ready: true, moved: ['/admin/enter'] })
  // Without one there is a box to paste it into, and nothing is touched.
  expect(enter('')).toEqual({ typed: '', box: true, ready: false, moved: [] })
  expect(enter('#words')).toEqual({ typed: '', box: true, ready: false, moved: [] })
})

const happens = (type, more = {}) => Object.assign(new Event(type, { cancelable: true }), more)

test('a form is sent once, and is ready again if someone comes back to it', () => {
  const [doc, page] = [new EventTarget(), new EventTarget()]
  startOnce(doc, page)
  // An event's target is the thing it was sent to, so each stands for a form.
  const send = () => { const e = happens('submit'); doc.dispatchEvent(e); return !e.defaultPrevented }
  expect([send(), send(), send()]).toEqual([true, false, false])
  page.dispatchEvent(happens('pageshow'))
  expect([send(), send()]).toEqual([true, false])
})

test('a password can be seen as it is typed, and is a password again when it is sent', () => {
  const form = new EventTarget()
  const input = { type: 'password', form, focused: 0, focus() { input.focused += 1 } }
  const word = { textContent: 'Show' }
  const button = Object.assign(new EventTarget(), { hidden: true, querySelector: () => word })
  startSecret({ querySelector: what => ({ input, button })[what] })
  expect(button.hidden).toBe(false)
  const press = () => { button.dispatchEvent(happens('click')); return [input.type, word.textContent] }
  expect(press()).toEqual(['text', 'Hide'])
  expect(press()).toEqual(['password', 'Show'])
  press()
  form.dispatchEvent(happens('submit'))
  expect([input.type, word.textContent, input.focused]).toEqual(['password', 'Show', 3])
})

// Something on a page that classes are put on and that can be moved to.
function thing(more = {}) {
  const classes = new Set()
  const own = Object.assign(new EventTarget(), { inert: false, focused: 0, scrollTop: 90, focus() { own.focused += 1 }, classList: { toggle: (cls, on) => { if (on) classes.add(cls); else classes.delete(cls) } }, has: cls => classes.has(cls) }, more)
  return own
}

test('the menu opens over the page and closes again, and sends nobody anywhere', () => {
  const [close, opener, tile, behind, html, page, wide] = Array.from({ length: 7 }, () => thing())
  const side = thing({ querySelector: () => close })
  const doc = Object.assign(new EventTarget(), { documentElement: html, querySelectorAll: what => ({ '[data-behind]': [behind], '[data-side-open]': [opener, tile] })[what] })
  startMenu(side, { doc, page, wide })
  const press = (what) => { const e = happens('click'); what.dispatchEvent(e); return e.defaultPrevented }
  const isOpen = () => [side.has('side-open'), html.has('side-out'), behind.inert]
  const [OPEN, SHUT] = [[true, true, true], [false, false, false]]
  expect(isOpen()).toEqual(SHUT)

  // It is opened at its top, and Tab goes on from there.
  expect(press(opener)).toBe(true)
  expect(isOpen()).toEqual(OPEN)
  expect([side.scrollTop, side.focused]).toEqual([0, 1])
  // Closed, whoever opened it is back at what they pressed.
  expect(press(close)).toBe(true)
  expect(isOpen()).toEqual(SHUT)
  expect([opener.focused, tile.focused]).toEqual([1, 0])
  press(tile)
  doc.dispatchEvent(happens('keydown', { key: 'a' }))
  expect(isOpen()).toEqual(OPEN)
  doc.dispatchEvent(happens('keydown', { key: 'Escape' }))
  expect(isOpen()).toEqual(SHUT)
  expect([opener.focused, tile.focused]).toEqual([1, 1])
  // A screen that is turned, or come back to, has it closed.
  for (const [what, type] of [[wide, 'change'], [page, 'pageshow']]) {
    press(opener)
    what.dispatchEvent(happens(type))
    expect(isOpen()).toEqual(SHUT)
  }
  // Someone who came to it by its link goes back by the other one.
  expect(press(close)).toBe(false)
})

test('something is found in a long list by any of its words, and a part with none is put away', () => {
  const row = (textContent, says) => ({ textContent, dataset: { says }, hidden: false })
  const part = (ariaLabel, ...rows) => ({ ariaLabel, hidden: false, rows, querySelectorAll: () => rows })
  const [funded, wished] = [part('Funded already', row('Football goals \u00a310,000 On the site', 'Nets and wheels'), row("The girls\u2019 caf\u00e9 On the site")), part('Wished for', row('A netball scoreboard Hidden'))]
  const none = { hidden: true }
  const input = Object.assign(new EventTarget(), { value: '' })
  const [label, page] = [{ hidden: true, querySelector: () => input }, new EventTarget()]
  startFind(label, { doc: { querySelector: () => none, querySelectorAll: () => [funded, wished] }, page })
  expect(label.hidden).toBe(false)
  const find = (words) => {
    input.value = words
    input.dispatchEvent(happens('input'))
    return [[...funded.rows, ...wished.rows].map(r => !r.hidden), [funded, wished].map(p => !p.hidden), !none.hidden]
  }
  expect(find('GOALS foot')).toEqual([[true, false, false], [true, false], false])
  // By what it is about as well, though that is not on the screen.
  expect(find('wheels')).toEqual([[true, false, false], [true, false], false])
  expect(find("girls' cafe")).toEqual([[false, true, false], [true, false], false])
  expect(find('hidden')).toEqual([[false, false, true], [false, true], false])
  expect(find('funded goals')).toEqual([[true, false, false], [true, false], false])
  expect(find('umbrella')).toEqual([[false, false, false], [false, false], true])
  expect(find('  ')).toEqual([[true, true, true], [true, true], false])
  // The browser may have kept what was typed, when a page is come back to.
  input.value = 'netball'
  page.dispatchEvent(happens('pageshow'))
  expect(funded.hidden).toBe(true)
})

test('the day that is pointed at says how many it was', () => {
  const said = { textContent: '' }
  const listens = {}
  startDays({ querySelector: () => said, addEventListener: (type, does) => { listens[type] = does } })
  const over = { closest: () => ({ querySelector: () => ({ textContent: '5 January: 9' }) }) }
  listens.pointermove({ target: over })
  expect(said.textContent).toBe('5 January: 9')
  listens.pointermove({ target: { closest: () => null } })
  expect(said.textContent).toBe('')
  listens.pointerdown({ target: over })
  listens.pointerleave()
  expect(said.textContent).toBe('')
})

test('a total is given today as its day, unless a day has been chosen', () => {
  const [sum, day] = [Object.assign(new EventTarget(), { value: '' }), Object.assign(new EventTarget(), { value: '2026-11-01' })]
  startTotals({ dataset: { today: '2027-01-12' }, querySelectorAll: () => [sum, day] })
  const type = (box, value) => { box.value = value; box.dispatchEvent(happens('input')) }
  type(sum, '4')
  expect(day.value).toBe('2027-01-12')
  type(sum, ' ')
  expect(day.value).toBe('')
  type(day, '2027-01-02')
  type(sum, '400')
  expect(day.value).toBe('2027-01-02')
})

// The form a photograph is added with. A picture is as wide as its file
// says, and one that says nothing cannot be read.
function send({ canvas = true } = {}) {
  const drawn = []
  const input = Object.assign(new EventTarget(), { files: [], wrong: '', setCustomValidity(words) { input.wrong = words }, reportValidity() {} })
  const shown = canvas ? { hidden: true, getContext: () => ({ drawImage: (picture, x, y, w, h) => drawn.push([picture.of, w, h]) }) } : null
  const button = { textContent: 'Add it', dataset: { sending: 'Sending it...' } }
  const form = Object.assign(new EventTarget(), { dataset: { send: '15' }, querySelector: what => ({ 'input[type="file"]': input, '[data-chosen]': shown, '[data-sending]': button })[what] })
  const page = Object.assign(new EventTarget(), { createImageBitmap: async (file) => { await file.slow; if (!file.width) throw new Error('unread'); return { of: file.name, width: file.width, height: file.width / 2, close() {} } } })
  startSend(form, page)
  const choose = async (...files) => { input.files = files; input.dispatchEvent(happens('change')); await new Promise(resolve => { setTimeout(resolve) }) }
  return { input, shown, button, form, page, drawn, choose }
}

test('a photograph is shown when it is chosen, no larger than it needs to be', async () => {
  const at = send()
  await at.choose({ name: 'match.jpg', size: 4e6, width: 4000 })
  expect(at.drawn).toEqual([['match.jpg', 640, 320]])
  expect([at.shown.hidden, at.shown.width, at.shown.height, at.input.wrong]).toEqual([false, 640, 320, ''])
  // One that cannot be read is not shown, and is still sent to be told why.
  await at.choose({ name: 'words.jpg', size: 10 })
  expect([at.shown.hidden, at.input.wrong]).toEqual([true, ''])
  await at.choose()
  expect(at.shown.hidden).toBe(true)
})

test('one that is too large is said to be before it is sent', async () => {
  const at = send()
  await at.choose({ name: 'huge.png', size: 15 * 1024 * 1024 + 1, width: 9000 })
  expect(at.input.wrong).toBe('That is 16 MB, and the most is 15. Please choose a smaller copy of it.')
  expect(at.drawn).toEqual([])
  await at.choose({ name: 'small.png', size: 15 * 1024 * 1024, width: 300 })
  expect([at.input.wrong, at.drawn]).toEqual(['', [['small.png', 300, 150]]])
  // A film has nowhere to be shown, and is measured the same.
  const film = send({ canvas: false })
  await film.choose({ name: 'huge.mp4', size: 1e9 })
  expect(film.input.wrong).toMatch(/^That is 954 MB/)
})

test('the last one chosen is the one that is shown, however long each takes', async () => {
  const at = send()
  let ready
  const slow = new Promise(resolve => { ready = resolve })
  await at.choose({ name: 'first.jpg', size: 1, width: 100, slow })
  await at.choose({ name: 'second.jpg', size: 1, width: 200 })
  ready()
  await new Promise(resolve => { setTimeout(resolve) })
  expect(at.drawn).toEqual([['second.jpg', 200, 100]])
})

test('the button says that it is being sent, until someone comes back', () => {
  const at = send()
  at.form.dispatchEvent(happens('submit'))
  expect(at.button.textContent).toBe('Sending it...')
  at.page.dispatchEvent(happens('pageshow'))
  expect(at.button.textContent).toBe('Add it')
})

test('what is to stay in a photograph is shown as it is chosen', () => {
  const has = new Set(['photo', 'photo-top'])
  const form = Object.assign(new EventTarget(), { querySelector: () => ({ classList: { toggle: (name, on) => { if (on) has.add(name); else has.delete(name) } } }) })
  startCut(form)
  const change = (name, value) => { const e = happens('change'); Object.defineProperty(e, 'target', { value: { name, value } }); form.dispatchEvent(e) }
  change('focus', 'left')
  expect([...has]).toEqual(['photo', 'photo-left'])
  change('words', 'bottom')
  change('focus', 'middle')
  expect([...has]).toEqual(['photo'])
})

// A form with a box of each kind, as a browser has them: what the page
// had in each, and what is in it now.
function keep({ said = false, title = 'As it was' } = {}) {
  const boxes = {
    token: { type: 'hidden', defaultValue: 'x', value: 'x' },
    title: { type: 'text', defaultValue: 'As it was', value: title },
    words: { type: 'textarea', defaultValue: 'One.\nTwo.', value: 'One.\nTwo.' },
    kind: { type: 'select-one', options: [{ defaultSelected: false }, { defaultSelected: true }], selectedIndex: 1 },
    sport: { type: 'select-one', options: [{ defaultSelected: false }, { defaultSelected: false }], selectedIndex: 0 },
    shown: { type: 'checkbox', defaultChecked: true, checked: true, defaultValue: 'yes', value: 'yes' },
    left: { type: 'radio', defaultChecked: false, checked: false, defaultValue: 'left', value: 'left' },
    file: { type: 'file', files: [], defaultValue: '', value: '' },
    save: { type: 'submit', value: 'save' },
  }
  const form = Object.assign(new EventTarget(), { querySelector: () => (said ? {} : null), elements: Object.values(boxes) })
  const page = new EventTarget()
  startKeep(form, page)
  const leaving = () => { const e = happens('beforeunload'); page.dispatchEvent(e); return !e.defaultPrevented }
  return { ...boxes, form, page, leaving }
}

test('a line stays one line, whichever way a new one is asked for', () => {
  const box = new EventTarget()
  startLine(box)
  const lets = (inputType) => { const e = Object.assign(happens('beforeinput'), { inputType }); box.dispatchEvent(e); return !e.defaultPrevented }
  expect(['insertText', 'insertLineBreak', 'insertParagraph', 'insertFromPaste', 'deleteContentBackward'].filter(lets)).toEqual(['insertText', 'insertFromPaste', 'deleteContentBackward'])
})

test('leaving asks first only when something has been typed and not saved', () => {
  const at = keep()
  expect(at.leaving()).toBe(true)
  for (const [box, what, to] of [['title', 'value', 'Half typed'], ['title', 'value', ''], ['words', 'value', 'One.'], ['kind', 'selectedIndex', 0], ['sport', 'selectedIndex', 1], ['shown', 'checked', false], ['left', 'checked', true], ['file', 'files', [{ name: 'match.jpg' }]]]) {
    const was = at[box][what]
    at[box][what] = to
    expect(at.leaving(), `${box}: ${to}`).toBe(false)
    at[box][what] = was
    expect(at.leaving(), box).toBe(true)
  }
  // Pressing Save is not leaving it.
  at.title.value = 'Ready'
  at.form.dispatchEvent(happens('submit'))
  expect(at.leaving()).toBe(true)
  // Coming back to it is.
  at.page.dispatchEvent(happens('pageshow'))
  expect(at.leaving()).toBe(false)
  // One that came back with something to put right has not been saved yet.
  expect(keep({ said: true }).leaving()).toBe(false)
  // Nor has one that someone came back to with the Back button, where the
  // browser has put what they typed in it before the script begins.
  expect(keep({ title: 'Typed before' }).leaving()).toBe(false)
})
