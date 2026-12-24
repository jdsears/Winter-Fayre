// A pencil's form beside the page it is on (../server/render/admin/panel.js).
//
// With no script a pencil leads to its form's own screen, and saving leads
// back to the page. This does the same without leaving. The form opens at
// the side of the page, which steps back to make room for it and changes as
// someone types, or on a phone over all of it. Pressing the words
// themselves does what their pencil does, and opens the form at them.
//
// The screens are the admin's own, asked for as a browser would ask and
// put in the panel as they are. So there is no other way in for a change:
// each is checked, saved and written in the log as it would be without
// this, and whatever this cannot show is left to the browser.

import { isChanged, startBrought } from './desk.js'
import { writerOf } from './writing.js'

const PAUSE_MS = 450
const RINGED_MS = 2200

const read = (text) => new DOMParser().parseFromString(text, 'text/html')

// Makes one part of a page the same as another, by changing only what is
// different: what stays as it was does not blink, or load again. Gives
// what was changed, in the order it is on the page.
export function match(now, next, changed = []) {
  if (now.isEqualNode(next)) return changed
  if (now.nodeName !== next.nodeName || now.id !== next.id) { now.replaceWith(next); changed.push(next); return changed }
  if (now.nodeType !== 1) { now.nodeValue = next.nodeValue; changed.push(now); return changed }
  for (const { name } of [...now.attributes]) if (!next.hasAttribute(name)) now.removeAttribute(name)
  for (const { name, value } of [...next.attributes]) if (now.getAttribute(name) !== value) now.setAttribute(name, value)
  const [olds, news] = [[...now.childNodes], [...next.childNodes]]
  // What is the same at the start and at the end is left, so something put
  // in, or taken out, moves nothing but what comes after it.
  let start = 0
  while (start < olds.length && start < news.length && olds[start].isEqualNode(news[start])) start += 1
  let [a, b] = [olds.length, news.length]
  while (a > start && b > start && olds[a - 1].isEqualNode(news[b - 1])) { a -= 1; b -= 1 }
  const [was, is, after] = [olds.slice(start, a), news.slice(start, b), olds[a] || null]
  for (const [i, node] of is.entries()) {
    if (was[i]) match(was[i], node, changed)
    else { now.insertBefore(node, after); changed.push(node) }
  }
  for (const node of was.slice(is.length)) node.remove()
  return changed
}

// What a pencil is about: the card it is on, or the part of the page it is
// at the top of.
const around = (pencil) => (pencil?.matches('.pencil-on') ? pencil.offsetParent : pencil?.closest('section, header')) || null

// Words as they are looked for, whichever way their apostrophes lean.
const plainly = (text) => text.replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').toLowerCase()

// The box that some words of the page came from, and how far into it.
export function boxWith(boxes, words) {
  const said = plainly(words).replace(/\s+/g, ' ').trim()
  if (!said) return null
  const all = boxes.map(box => ({ box, has: plainly(writerOf(box)?.says() ?? box.value) })).filter(b => b.has.trim())
  const is = all.find(b => b.has.trim() === said) || all.find(b => b.has.includes(said)) || all.find(b => b.has.length > 8 && said.includes(b.has.trim()))
  return is ? { box: is.box, from: Math.max(0, is.has.indexOf(said)) } : null
}

export function startPanel(doc, page) {
  const parts = doc.querySelector('[data-panel-parts]')
  if (!parts || !page.HTMLDialogElement) return
  doc.body.append(doc.importNode(parts.content, true))
  const [panel, peek, site, bar, main] = ['[data-panel]', '[data-peek]', '.site', '.bar-foot', 'main'].map(s => doc.querySelector(s))
  const part = (name) => panel.querySelector(`[data-panel-${name}]`)
  const [inside, back, lost, failed, asks] = ['in', 'back', 'lost', 'failed', 'asks'].map(part)
  const wide = page.matchMedia('(min-width: 1000px)')
  const mouse = page.matchMedia('(hover: hover) and (pointer: fine)')
  const pencils = () => [...main.querySelectorAll('[data-pencil]')]

  let on = false // whether someone is changing something, though they may be looking at the page meanwhile
  let mark = null // the pencil it was opened with, or that of what it is adding
  let at = null // the screen in it
  let trail = [] // and those that led there
  let before = null // the page as it is saved, while something that is not is being shown
  let last = [] // what was changed on it the last time that anything was
  let turn = 0 // which of the screens asked for is the last
  let busy = false // whether something has been sent, and not answered
  let looking = null // the last look at how it would be
  let pause = null
  let answer = null // what is waiting to be told whether to leave something unsaved
  let again = null // makes what is in it ready to be sent again
  let leaving = false // whether the browser has been told to go somewhere

  const form = () => inside.querySelector('form')
  const unsaved = () => on && [...inside.querySelectorAll('form')].some(f => f.querySelector('.form-said') || [...f.elements].some(isChanged))

  // The page, and the part of it that is being changed.

  // Does something that moves the page, and leaves this where it was on
  // the screen.
  function steady(el, work) {
    const was = el?.getBoundingClientRect().top
    work()
    if (el?.isConnected) page.scrollBy({ top: el.getBoundingClientRect().top - was, behavior: 'instant' })
  }
  // Marked, for as long as it is that and no other. The page is left as it
  // was, down to the last letter.
  const marker = (cls) => {
    let marked = null
    return (el) => {
      if (el === marked) return
      marked?.classList.remove(cls)
      if (marked && !marked.className) marked.removeAttribute('class')
      marked = el
      el?.classList.add(cls)
    }
  }
  const ring = marker('is-changing')
  const nearing = marker('is-near')
  // The page as it is saved, or as it was sent to be looked at.
  function become(next) {
    ring(null)
    nearing(null)
    const changed = match(main, next)
    if (changed.length) last = changed
  }
  function restore() {
    if (before) become(before)
    before = null
  }
  // Brought into sight, if it is not: all of it if there is room for that,
  // and if not, whatever has just been changed in it.
  function show(el) {
    ring(el)
    if (!el) return
    const room = page.innerHeight
    const tall = el.getBoundingClientRect().height > room
    const is = (tall && last.map(n => (n.nodeType === 1 ? n : n.parentElement)).findLast(n => n && el.contains(n) && n.getClientRects().length)) || el
    const { top, bottom, height } = is.getBoundingClientRect()
    if (top < 0 || bottom > room) is.scrollIntoView({ block: height > room * .8 ? 'start' : 'center', behavior: 'instant' })
  }
  const about = () => around(doc.getElementById(mark))
  function step() {
    const all = doc.documentElement.clientWidth
    site.style.setProperty('--smaller', String((all - panel.offsetWidth) / all))
  }

  // The panel, open and shut.

  function appear() {
    if (panel.open) return
    peeking(false)
    if (!wide.matches) { panel.showModal(); return }
    steady(about() || main, () => { panel.show(); step(); doc.body.classList.add('has-panel') })
  }
  // On a phone the panel makes way for the page as it would be, and a bar
  // leads back.
  function peeking(is) {
    peek.hidden = !is
    bar.hidden = is
    doc.body.classList.toggle('is-looking', is)
  }
  function vanish() {
    steady(about() || main, () => { panel.close(); doc.body.classList.remove('has-panel') })
  }
  // The browser's own Back shuts it, as it would shut anything on a phone.
  const KEPT = { panel: true }
  function open() {
    if (!on) {
      on = true
      page.history.scrollRestoration = 'manual'
      page.history.pushState(KEPT, '')
    }
    appear()
  }
  function shut() {
    // What comes once it is shut is let go, but for what is being saved.
    if (!busy) { turn += 1; panel.setAttribute('aria-busy', 'false') }
    looking?.abort()
    page.clearTimeout(pause)
    restore()
    vanish()
    on = false
    ring(null)
    peeking(false)
    inside.replaceChildren()
    ;(doc.getElementById(mark) || bar.querySelector('a')).focus({ preventScroll: true })
    if (page.history.state?.panel) page.history.back()
  }

  // Whether to go on, if that would lose something. It is asked in the
  // panel, where what would be lost is.
  function mayLeave() {
    answer?.(false)
    if (!unsaved()) return Promise.resolve(true)
    appear()
    asks.hidden = false
    part('stay').focus()
    return new Promise((resolve) => { answer = (is) => { answer = null; asks.hidden = true; resolve(is) } })
  }

  // What is in it.

  // Asks the site for something: { to, next }, where it led and the page
  // that came back, or null if there was no answer to use.
  async function ask(address, options) {
    const mine = turn += 1
    looking?.abort()
    page.clearTimeout(pause)
    lost.hidden = true
    failed.hidden = true
    panel.setAttribute('aria-busy', 'true')
    try {
      const res = await page.fetch(address, options)
      const next = read(await res.text())
      if (mine !== turn) return null
      if (res.status < 500) return { to: new URL(res.url), next, moved: res.redirected }
      failed.hidden = false
    } catch {
      if (mine === turn) lost.hidden = false
    } finally {
      if (mine === turn) panel.setAttribute('aria-busy', 'false')
    }
    return null
  }
  // Said in the panel, and looked at, unless it has been shut meanwhile.
  function say() {
    if (!on) return
    appear()
    const said = [lost, failed].find(s => !s.hidden)
    said?.scrollIntoView({ block: 'nearest' })
    said?.focus()
  }

  // A screen of the admin, without its menu. False if that is not what it is.
  function put(next, words = '') {
    const [head, body] = ['.desk-head', '.desk-in'].map(s => next.querySelector(s))
    if (!body) return false
    inside.replaceChildren(head, body)
    again = startBrought(inside)
    const title = inside.querySelector('h1')
    title.tabIndex = -1
    panel.setAttribute('aria-label', title.textContent)
    back.hidden = !trail.length
    part('note').hidden = !back.hidden || !inside.querySelector('button[value="look"]')
    panel.scrollTop = 0
    const wrong = inside.querySelector('#said')
    if (wrong || !goTo(words)) (wrong || title).focus()
    // One that asks whether to do something is about a change already.
    if (wide.matches && inside.querySelector('[data-looks]')) look()
    return true
  }
  // To the box that these words of the page are in. False if there is none.
  function goTo(words) {
    const found = boxWith([...inside.querySelectorAll('input:not([type="hidden"]), textarea')], words)
    if (!found) return false
    const writer = writerOf(found.box)
    if (writer) writer.goTo(found.from)
    else found.box.focus()
    if (!writer && 'selectionStart' in found.box) found.box.setSelectionRange(found.from, found.from)
    return true
  }
  async function go(address, words = '') {
    const got = await ask(address)
    if (!got) { say(); return }
    if (put(got.next, words)) { at = address; return }
    // Something else, such as being asked to sign in again.
    leaving = true
    page.location.assign(address)
  }

  // Sent as the browser would send it, with the button that was pressed.
  async function send(of, button) {
    if (busy) return
    const data = new FormData(of)
    if (button?.name) data.append(button.name, button.value)
    const address = button?.hasAttribute('formaction') ? button.formAction : of.action
    const isLook = button?.value === 'look'
    if (isLook) data.append('live', '1')
    // What is not a picture, or already says that it is being sent, says so.
    const words = button && !button.firstElementChild && !of.matches('[data-send]') ? button.textContent : null
    if (words) button.textContent = button.value === 'save' ? panel.dataset.saving : panel.dataset.waiting
    busy = true
    const got = await ask(address, { method: 'POST', body: of.enctype === 'multipart/form-data' ? data : new URLSearchParams(data) })
    busy = false
    if (words) button.textContent = words
    again()
    if (!got) { say(); return }
    if (got.next.body.matches('[data-editing]')) {
      if (isLook) glance(got.next)
      else arrive(got)
      return
    }
    appear()
    if (put(got.next)) {
      if (got.moved) refresh()
      return
    }
    leaving = true
    if (button?.name) {
      const pressed = Object.assign(doc.createElement('input'), { type: 'hidden', name: button.name, value: button.value })
      of.append(pressed)
    }
    of.action = address
    of.submit()
  }

  // The page as it would be, until it is saved or left alone.
  function suppose(next) {
    ring(null)
    nearing(null)
    before ||= main.cloneNode(true)
    become(next.querySelector('main'))
    // Something new is what has a pencil that was not there.
    const had = new Set([...before.querySelectorAll('[data-pencil]')].map(p => p.id))
    const added = pencils().find(p => !had.has(p.id))
    show(around(added) || about())
  }
  async function look() {
    const button = inside.querySelector('button[value="look"]')
    if (!button || busy) return
    looking?.abort()
    const own = looking = new AbortController()
    const data = new FormData(button.form)
    data.append('do', 'look')
    data.append('live', '1')
    try {
      const res = await page.fetch(button.formAction, { method: 'POST', body: new URLSearchParams(data), signal: own.signal })
      const next = read(await res.text())
      if (res.ok && !own.signal.aborted && next.body.matches('[data-editing]')) suppose(next)
    } catch { /* It is only to look at, and is asked for again as more is typed. */ }
  }
  function glance(next) {
    vanish()
    peeking(true)
    suppose(next)
    peek.querySelector('strong').focus({ preventScroll: true })
  }

  // Saved: back to the page, at what was changed.
  function arrive({ to, next }) {
    const own = `edit-${to.searchParams.get('at')}-${to.searchParams.get('entry')}`
    // It may have moved, or gone, and have led to another page.
    if (to.pathname !== page.location.pathname) {
      leaving = true
      page.location.assign(`${to.pathname}${to.search}#${own}`)
      return
    }
    before = null
    become(next.querySelector('main'))
    match(bar, next.querySelector('.bar-foot'))
    if (doc.getElementById(own)) mark = own
    shut()
    const changed = about()
    show(changed)
    page.setTimeout(() => { if (!on) ring(null) }, RINGED_MS)
  }
  // Something was changed, and there is more to do in the panel.
  async function refresh() {
    try {
      const res = await page.fetch(page.location.pathname)
      const next = read(await res.text())
      if (!on || !next.body.matches('[data-editing]')) return
      before = null
      become(next.querySelector('main'))
      ring(about())
    } catch { /* The page is as it was until it is opened again. */ }
  }

  async function press({ id, href, pathname }, words = '') {
    if (busy || (on && id && id === mark && !trail.length && goTo(words)) || !await mayLeave()) return
    restore()
    // Something may be on a page twice, and has its mark on the first.
    mark = id || pencils().find(p => p.id && p.pathname === pathname)?.id
    trail = []
    if (!on) inside.replaceChildren()
    open()
    show(about())
    await go(href, words)
  }

  // What is pressed. Another tab, or another window, is the browser's.
  const ordinary = (e) => !(e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
  doc.addEventListener('click', async (e) => {
    const link = e.target.closest('a[href]')
    if (!ordinary(e)) return
    if (link?.matches('[data-pencil]')) {
      e.preventDefault()
      await press(link)
    } else if (link && inside.contains(link) && link.origin === page.location.origin && link.pathname.startsWith('/admin/') && !link.pathname.startsWith('/admin/site')) {
      e.preventDefault()
      if (busy || !await mayLeave()) return
      if (at) trail.push(at)
      await go(link.href)
    } else if (!link && mouse.matches && main.contains(e.target) && !e.target.closest('button, input, select, textarea, summary') && page.getSelection().isCollapsed) {
      const pencil = pencilOver(e.target)
      if (pencil) await press(pencil, e.target.textContent)
    }
  })
  // The pencil of the card, or of the part of the page, that something is
  // in. A part may have several, and the one for its words is meant.
  function pencilOver(el) {
    const of = new Map()
    for (const p of pencils()) if (p.matches('.pencil-on, [id^="edit-words-"], [id^="edit-news-"]')) of.set(around(p), of.get(around(p)) || p)
    for (let a = el; a && a !== main; a = a.parentElement) if (of.has(a)) return of.get(a)
    return null
  }
  main.addEventListener('pointerover', ({ target }) => { if (mouse.matches) nearing(target.closest('a, button') ? null : around(pencilOver(target))) })
  main.addEventListener('pointerleave', () => nearing(null))

  panel.addEventListener('submit', (e) => {
    if (e.defaultPrevented) return
    e.preventDefault()
    send(e.target, e.submitter)
  })
  const typed = () => {
    if (!wide.matches) return
    page.clearTimeout(pause)
    pause = page.setTimeout(look, PAUSE_MS)
  }
  inside.addEventListener('input', typed)
  inside.addEventListener('change', typed)

  const leave = async () => { if (!busy && await mayLeave()) shut() }
  part('close').addEventListener('click', leave)
  back.addEventListener('click', async () => { if (!busy && await mayLeave()) await go(trail.pop()) })
  part('stay').addEventListener('click', () => { answer?.(false); (form()?.querySelector('input:not([type="hidden"]), textarea') || back).focus() })
  part('leave').addEventListener('click', () => answer?.(true))
  peek.querySelector('[data-peek-back]').addEventListener('click', () => { appear(); inside.querySelector('h1').focus() })
  peek.querySelector('[data-peek-save]').addEventListener('click', () => {
    const button = inside.querySelector('button[value="save"]')
    send(button.form, button)
  })
  // Changing one's mind about which file to choose is a cancel as well.
  panel.addEventListener('cancel', (e) => { if (e.target === panel) { e.preventDefault(); leave() } })
  // A browser may shut it all the same, if it is asked twice.
  panel.addEventListener('close', () => { if (on && !panel.open && peek.hidden) shut() })
  panel.addEventListener('keydown', (e) => { if (e.key === 'Escape' && wide.matches) leave() })
  page.addEventListener('popstate', async () => {
    // Safari puts the page back where it was after saying this, unless it
    // is still told not to.
    if (!on) { page.setTimeout(() => { if (!on) page.history.scrollRestoration = 'auto' }); return }
    page.history.pushState(KEPT, '')
    await leave()
  })
  page.addEventListener('beforeunload', (e) => { if (!leaving && unsaved()) e.preventDefault() })
  page.addEventListener('resize', () => { if (panel.open && wide.matches) step() })
  wide.addEventListener('change', () => { if (panel.open) { vanish(); appear() } })
}
