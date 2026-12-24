// The box that a story is written in, with a button for a heading, a link
// and a photograph (../server/render/admin/writing.js).
//
// It stands in the place of a plain box, and looks as the page will. What
// is in it is put back into the plain box as it is written, with the same
// few signs (../shared/prose.js). So what is sent, checked and kept is
// plain words either way, and no markup ever is. What is pasted is read
// for its words, its headings and its links, and loses the rest.

import { readLink } from '../shared/links.js'
import { canLead, linesOf, partsOf, runsOf, written } from '../shared/prose.js'

const BLOCK = /^(?:ADDRESS|ARTICLE|ASIDE|BLOCKQUOTE|CENTER|D[DLT]|DIV|FIGCAPTION|FIGURE|FOOTER|FORM|H[1-6]|HEADER|HR|LI|MAIN|NAV|[OU]L|P|PRE|SECTION|TABLE|TBODY|TD|TFOOT|TH|THEAD|TR)$/
const HEADING = /^H[1-6]$/
const PHOTO = /^\d{1,9}$/
const UNSEEN = /^(?:BUTTON|HEAD|LINK|META|NOSCRIPT|SCRIPT|STYLE|TEMPLATE|TITLE|SVG)$/i
// What a word processor puts before each thing in a list.
const isBullet = (el) => /mso-list:\s*ignore/i.test(el.getAttribute('style') || '')

// What there is in some markup, as the parts of a story: the box itself
// (own), or whatever has been pasted into it. Only the box has links to
// the site's own pages: an address with no website in it, from anywhere
// else, led to somewhere there.
export function partsIn(root, own = false) {
  const parts = []
  let [runs, heading] = [[], false]
  const end = () => {
    if (runs.some(r => r.words.trim())) parts.push(heading ? { kind: 'heading', words: runs.map(r => r.words).join('') } : { kind: 'words', runs })
    runs = []
  }
  const add = (words, to) => {
    const last = runs.at(-1)
    if (last && last.to === to) last.words += words
    else runs.push(to ? { words, to } : { words })
  }
  const walk = (node, to) => {
    for (const child of node.childNodes) {
      if (child.nodeType === 3) add(child.nodeValue.replace(/[\s\u00a0]+/g, ' '), to)
      if (child.nodeType !== 1 || UNSEEN.test(child.nodeName) || isBullet(child)) continue
      const photo = child.getAttribute('data-photo')
      if (photo !== null) {
        end()
        if (PHOTO.test(photo)) parts.push({ kind: 'photo', id: Number(photo) })
      } else if (child.nodeName === 'BR') {
        if (heading) add(' ')
        else end()
      } else if (BLOCK.test(child.nodeName)) {
        const was = heading
        end()
        heading ||= HEADING.test(child.nodeName)
        walk(child, to)
        end()
        heading = was
      } else walk(child, child.nodeName === 'A' ? child.getAttribute('data-to') || leadsTo(child.getAttribute('href'), own) || to : to)
    }
  }
  walk(root)
  end()
  return parts
}
const leadsTo = (href, own) => (own ? href : /^https:\/\//i.test(href || '') ? readLink(href).value : undefined)

// The boxes that have been started, each with a way to its words.
const WRITERS = new WeakMap()
export const writerOf = (box) => WRITERS.get(box)

//   start   starts whatever is in a form that is brought in, and gives a
//           way to make it ready to be sent again (desk.js)
export function startWriting(box, start) {
  const doc = box.ownerDocument
  const page = doc.defaultView
  const own = box.form.parentElement
  const template = own.querySelector('[data-writing-parts]')
  if (!template) return
  const made = doc.importNode(template.content, true)
  const [writing, figure, linker, album] = ['[data-write]', '[data-photo]', '[data-picker="link"]', '[data-picker="photo"]'].map(s => made.querySelector(s))
  const [area, told, asHeading, asLink, asPhoto] = ['[data-write-in]', '[data-write-said]', '[data-write-heading]', '[data-write-link]', '[data-write-photo]'].map(s => writing.querySelector(s))
  const isStory = box.dataset.writing === 'story'
  if (!isStory) {
    asHeading.remove()
    asPhoto?.remove()
  }
  let wrote = null // what was last put in the plain box from here
  let caret = null // where the caret was last

  // ---- what is in it

  const paragraph = () => { const p = doc.createElement('p'); p.append(doc.createElement('br')); return p }
  function linked(words, to) {
    const a = doc.createElement('a')
    a.textContent = words
    a.dataset.to = to
    // One that could do anything but lead somewhere is only words here.
    if (/^(?:https:\/|\/(?!\/))/.test(to)) a.href = to
    return a
  }
  function shot(id) {
    const el = figure.cloneNode(true)
    el.dataset.photo = id
    dress(el)
    return el
  }
  // Its picture, and what it shows, once those have been read.
  function dress(el) {
    const id = Number(el.dataset.photo)
    const says = el.querySelector('[data-photo-says]')
    says.textContent = `Photograph ${id}`
    shelf().then((all) => {
      const is = all?.get(id)
      if (is) Object.assign(el.querySelector('img'), { ...is.shot, hidden: false })
      if (all) says.textContent = is ? is.words : `Photograph ${id} ${says.dataset.gone}`
    })
  }
  const DRAWN = {
    photo: ({ id }) => shot(id),
    heading: ({ words }) => { const h = doc.createElement('h2'); h.textContent = words; return h },
    words: ({ runs }) => { const p = doc.createElement('p'); p.append(...runs.map(r => (r.to && !r.bare ? linked(r.words, r.to) : r.words))); return p },
  }
  const drawn = parts => parts.map(part => DRAWN[part.kind](part))
  // Only a story has headings and photographs. In any other box a line is
  // a line, whatever is in it.
  const asWords = part => ({ kind: 'words', runs: part.runs || [{ words: part.words }] })
  const allowed = parts => (isStory ? parts : parts.filter(p => p.kind !== 'photo').map(asWords))
  const inBox = text => (isStory ? partsOf(text) : linesOf(text).map(line => ({ kind: 'words', runs: runsOf(line) })))
  function fill() {
    wrote = box.value
    area.replaceChildren(...drawn(inBox(box.value)))
    tidy()
  }

  // Kept as a story may be, whatever a browser has made of it: a paragraph
  // to write in at both ends, no letters dressed up, and no link in a
  // heading. The caret stays where it was.
  function tidy() {
    const at = doc.getSelection()
    const was = area.contains(at.anchorNode) ? [at.anchorNode, at.anchorOffset, at.focusNode, at.focusOffset] : null
    let moved = false
    for (const el of area.querySelectorAll('b, big, em, font, i, small, span:not([data-photo-says]), strike, strong, u, h2 a')) { moved = true; el.replaceWith(...el.childNodes) }
    for (const el of area.querySelectorAll('[style]')) el.removeAttribute('style')
    for (const node of [...area.childNodes]) {
      if (node.nodeType === 1 && (BLOCK.test(node.nodeName) || node.dataset.photo)) continue
      moved = true
      if (node.nodeName === 'BR' || (node.nodeType === 3 && !node.nodeValue.trim())) { node.remove(); continue }
      const beside = node.previousSibling?.dataset?.loose ? node.previousSibling : null
      const p = beside || doc.createElement('p')
      if (!beside) { p.dataset.loose = 'yes'; node.before(p) }
      p.append(node)
    }
    for (const p of area.querySelectorAll('[data-loose]')) p.removeAttribute('data-loose')
    if (!area.firstElementChild || area.firstElementChild.dataset.photo) { moved = true; area.prepend(paragraph()) }
    if (area.lastElementChild.dataset.photo) area.append(paragraph())
    if (!moved || !was) return
    if (area.contains(was[0]) && area.contains(was[2]) && was[0] !== area) at.setBaseAndExtent(was[0], Math.min(was[1], length(was[0])), was[2], Math.min(was[3], length(was[2])))
    else at.collapse(area.firstElementChild, 0)
  }
  const length = (node) => (node.nodeType === 3 ? node.nodeValue.length : node.childNodes.length)

  // Put back in the plain box, which says so as if it had been typed there.
  function keep() {
    tidy()
    follow()
    const now = written(partsIn(area, true))
    if (now === box.value) return
    wrote = now
    box.value = now
    box.dispatchEvent(new page.Event('input', { bubbles: true }))
  }

  // ---- where the caret is

  const inside = () => { const at = doc.getSelection(); return at.rangeCount && area.contains(at.anchorNode) && area.contains(at.focusNode) ? at.getRangeAt(0) : null }
  const over = (selector) => { const { startContainer: at } = caret || {}; const el = at?.nodeType === 1 ? at : at?.parentElement; const is = el?.closest(selector); return is && area.contains(is) && is !== area ? is : null }
  const blockAt = (node) => { let at = node; while (at && at.parentNode !== area) at = at.parentNode; return at }
  function light() {
    const inHeading = Boolean(over('h2'))
    asHeading.setAttribute('aria-pressed', String(inHeading))
    asLink.classList.toggle('is-on', Boolean(over('a')))
    asLink.disabled = inHeading
  }
  function follow() {
    if (!area.isConnected) { doc.removeEventListener('selectionchange', follow); return }
    const now = inside()
    if (!now) return
    caret = now.cloneRange()
    light()
  }
  // Back to where it was, or to the end if it has not been here yet.
  function comeBack() {
    area.focus({ preventScroll: true })
    const at = doc.getSelection()
    if (!caret || !area.contains(caret.startContainer)) {
      caret = doc.createRange()
      caret.selectNodeContents(area.lastElementChild)
      caret.collapse(false)
    }
    at.removeAllRanges()
    at.addRange(caret)
    return at.getRangeAt(0)
  }
  // Done as if it had been typed, so that it can be undone in the same way.
  const put = (what, words) => doc.execCommand(what, false, words)
  const markup = (nodes) => { const holder = doc.createElement('div'); holder.append(...nodes); return holder.innerHTML }
  // Some words, and the links in them, in the line the caret is in.
  function putRuns(runs) {
    for (const { words, to } of runs) {
      put('insertText', words)
      if (!to) continue
      const at = doc.getSelection()
      const [node, end] = [at.anchorNode, at.anchorOffset]
      at.setBaseAndExtent(node, Math.max(0, end - words.length), node, end)
      put('createLink', to)
      at.collapseToEnd()
    }
  }

  // ---- the buttons

  const tell = (words = '') => { told.textContent = words }
  asHeading.addEventListener('click', () => {
    const { startContainer, endContainer } = comeBack()
    const [to, all] = [over('h2') ? 'p' : 'h2', [...area.children]]
    const [first, last] = [startContainer, endContainer].map(at => all.indexOf(blockAt(at)))
    // Each paragraph by itself: together, a browser makes one of them all.
    if (first !== last) {
      for (const block of all.slice(Math.max(0, first), last + 1).filter(b => !b.dataset.photo && b.textContent.trim())) {
        doc.getSelection().selectAllChildren(block)
        put('formatBlock', to)
      }
      doc.getSelection().collapseToEnd()
    } else put('formatBlock', to)
    keep()
  })

  // What the buttons open. It is shut by its own button, by Escape, or by
  // what it was opened for, and nothing in it is anything to do with the
  // form it was opened from.
  function picker(el) {
    if (!el) return null
    own.append(el)
    for (const what of ['input', 'change', 'keydown']) el.addEventListener(what, e => e.stopPropagation())
    const shut = () => { if (el.open) el.close() }
    el.querySelector('[data-picker-close]').addEventListener('click', shut)
    el.addEventListener('click', (e) => { if (e.target === el) shut() })
    // This is said a moment after it is shut, and it may be open again.
    el.addEventListener('close', () => {
      if (el.open) return
      el.querySelector('[data-shelf]')?.replaceChildren()
      el.querySelector('form')?.reset()
      comeBack()
    })
    return { el, shut, find: s => el.querySelector(s) }
  }

  const link = picker(linker)
  const { words: linkWords, page: linkPage, address: linkAddress } = link.find('form').elements
  const wrong = link.find('[data-wrong]')
  let changing = null // the link that is being changed
  const asked = () => { link.find('[data-address]').hidden = Boolean(linkPage.value) }
  linkPage.addEventListener('change', asked)
  function openLink() {
    const at = comeBack()
    changing = over('a')
    if (changing) at.selectNodeContents(changing)
    caret = at.cloneRange()
    const words = at.toString()
    if (blockAt(at.startContainer) !== blockAt(at.endContainer)) return tell(told.dataset.apart)
    if (words.length > linkWords.maxLength) return tell(told.dataset.long)
    tell()
    const to = changing?.dataset.to || ''
    linkWords.value = words.trim()
    linkPage.value = to
    if (linkPage.selectedIndex < 0) linkPage.value = ''
    linkAddress.value = linkPage.value ? '' : to
    wrong.hidden = true
    link.find('[data-off]').hidden = !changing
    asked()
    linker.showModal()
    ;(words ? (linkPage.value ? linkPage : linkAddress) : linkWords).focus()
  }
  asLink.addEventListener('click', openLink)
  link.find('form').addEventListener('submit', (e) => {
    e.preventDefault()
    e.stopPropagation()
    const [words, typed] = [linkWords.value.trim(), linkAddress.value.trim()]
    const { value: to, wrong: why } = linkPage.value ? { value: linkPage.value } : /^\/(?!\/)/.test(typed) ? { value: typed } : readLink(typed)
    if (!to || !words || !canLead({ words, to })) {
      wrong.textContent = why || ''
      wrong.hidden = false
      linkAddress.focus()
      return
    }
    const old = changing
    link.shut()
    const at = comeBack()
    if (old) at.selectNode(old)
    // A space that was chosen with the words stays outside the link.
    const [before, after] = old ? ['', ''] : [/^\s/, /\s$/].map(s => (s.test(at.toString()) ? ' ' : ''))
    putRuns([{ words: before }, { words, to }, { words: after }].filter(r => r.words))
    keep()
  })
  link.find('[data-off]').addEventListener('click', () => {
    link.shut()
    comeBack()
    put('unlink')
    keep()
  })

  // Every photograph there is, as the admin's own screen of them has them:
  // number to { shot, words, row }, or null if there was no answer.
  let all = null
  async function bring(address, options) {
    const res = await page.fetch(address, options)
    const next = new page.DOMParser().parseFromString(await res.text(), 'text/html')
    return { to: new URL(res.url), next }
  }
  const idIn = (href) => Number(/\/admin\/photos\/(\d+)/.exec(href)?.[1])
  function photosOf(next) {
    const list = next.querySelector('[data-every-photo]')
    return list && new Map([...list.querySelectorAll('.shot')].map((a) => {
      const [img, beside] = ['img', '.shot-words'].map(s => a.querySelector(s))
      const { alt: words } = img
      beside.textContent = words
      img.alt = ''
      return [idIn(a.getAttribute('href')), { shot: { src: img.getAttribute('src'), width: img.width, height: img.height }, words, row: a.closest('li') }]
    }))
  }
  function shelf(again = false) {
    if (again) all = null
    all ||= bring('/admin/photos').then(({ next }) => photosOf(next)).catch(() => null)
    return all
  }

  const photos = picker(asPhoto && isStory ? album : null)
  if (photos) {
    const [inIt, adding, lost, out, after] = ['[data-shelf]', '[data-new]', '[data-lost]', '[data-out]', '[data-next]'].map(photos.find)
    const say = (what) => {
      for (const el of [lost, out]) el.hidden = el !== what
      if (what === out) adding.hidden = true
      what?.scrollIntoView({ block: 'nearest' })
      what?.focus()
    }
    const choose = (id) => {
      const here = blockAt(caret?.startContainer) || area.lastElementChild
      photos.shut()
      const el = shot(id)
      const empty = here.nodeName === 'P' && !here.textContent.trim()
      if (empty && here !== area.firstElementChild) here.replaceWith(el)
      else here.after(el)
      tidy()
      const next = el.nextElementSibling
      doc.getSelection().collapse(next, 0)
      keep()
      shelf().then(() => el.scrollIntoView({ block: 'nearest' }))
    }
    // A form for a new one, brought from its own screen, with whatever was
    // wrong with it if it has been sent.
    let again = null
    const showForm = (next) => {
      const form = next.querySelector('.desk-form')
      if (!form) return say(out)
      adding.hidden = true
      inIt.replaceChildren(form)
      again = start(inIt)
      ;(form.querySelector('#said') || form.querySelector('input[type="file"]')).focus()
    }
    // What was asked for last is what is shown, so that nothing pressed on
    // a slow phone is lost, or covered by an answer that comes late. And
    // what comes once the window is shut is let go.
    let turn = 0
    const wait = async (work) => {
      const mine = turn += 1
      const still = () => mine === turn
      say(null)
      album.setAttribute('aria-busy', 'true')
      try { await work(still) } catch { if (still()) say(lost) }
      if (!still()) return
      again?.()
      album.setAttribute('aria-busy', 'false')
    }
    album.addEventListener('close', () => {
      if (album.open) return
      turn += 1
      album.setAttribute('aria-busy', 'false')
    })
    const show = (...rows) => {
      const list = doc.createElement('ul')
      list.className = 'shots'
      list.append(...rows)
      return list
    }
    const newForm = async (still) => {
      const { next } = await bring('/admin/photos/new')
      if (still()) showForm(next)
    }
    asPhoto.addEventListener('click', () => {
      comeBack()
      tell()
      adding.hidden = false
      after.hidden = true
      album.showModal()
      wait(async (still) => {
        const { next } = await bring('/admin/photos')
        if (!still()) return
        if (!next.querySelector('.desk')) return say(out)
        const some = photosOf(next)
        if (some) all = Promise.resolve(some)
        if (!some?.size) return newForm(still)
        inIt.replaceChildren(show(...[...some.values()].map(s => s.row)))
      })
    })
    adding.addEventListener('click', () => wait(newForm))
    inIt.addEventListener('click', (e) => {
      const one = e.target.closest('.shot')
      if (!one) return
      e.preventDefault()
      choose(idIn(one.getAttribute('href')))
    })
    // Sent once, however often its button is pressed.
    let sent = null
    inIt.addEventListener('submit', async (e) => {
      if (e.defaultPrevented) return
      e.preventDefault()
      e.stopPropagation()
      const form = e.target
      if (sent === form) return
      sent = form
      await wait(async (still) => {
        const { to, next } = await bring(form.action, { method: 'POST', body: new page.FormData(form) })
        if (!still()) return
        const id = idIn(to.pathname)
        if (!id) return showForm(next)
        await shelf(true)
        if (!still()) return
        // It is put in, unless there is something to look at again first.
        if (to.searchParams.get('done') === 'added') return choose(id)
        const said = next.querySelector('#said')
        inIt.replaceChildren(said, show((await shelf()).get(id).row))
        after.hidden = false
        said.focus()
      })
      if (sent === form) sent = null
    })
  }
  // Taken out of the story, and not deleted.
  function takeOut(el) {
    const [before, after] = [el.previousElementSibling, el.nextElementSibling]
    const at = doc.getSelection()
    if (after) at.collapse(after, 0)
    else { at.selectAllChildren(before); at.collapseToEnd() }
    el.remove()
    area.focus({ preventScroll: true })
    keep()
  }
  area.addEventListener('click', (e) => { if (e.target.closest('[data-photo-off]')) takeOut(e.target.closest('[data-photo]')) })
  // The one just before the caret, or just after it.
  function shotBeside(before) {
    const at = inside()
    if (!at?.collapsed) return null
    const block = blockAt(at.startContainer)
    const between = doc.createRange()
    between.selectNodeContents(block)
    if (before) between.setEnd(at.startContainer, at.startOffset)
    else between.setStart(at.startContainer, at.startOffset)
    const next = between.toString() ? null : before ? block.previousElementSibling : block.nextElementSibling
    return next?.dataset.photo ? next : null
  }

  // ---- what is typed

  area.addEventListener('drop', e => e.preventDefault())
  area.addEventListener('beforeinput', (e) => {
    // No letters are dressed up, whatever the keys for it are.
    if (/^format(?!Block)/.test(e.inputType)) e.preventDefault()
    // A new line is a new paragraph, whichever keys it is made with.
    if (e.inputType === 'insertLineBreak') { e.preventDefault(); put('insertParagraph') }
    // The keys that delete take a photograph out by itself, and leave the
    // paragraphs either side of it as they are.
    const photo = /^delete.*(Backward|Forward)$/.test(e.inputType) && shotBeside(e.inputType.endsWith('Backward'))
    if (photo) { e.preventDefault(); takeOut(photo) }
  })
  area.addEventListener('input', (e) => {
    if (e.isComposing) return
    follow()
    // After a heading come words.
    if (e.inputType === 'insertParagraph' && over('h2') && !over('h2').textContent) put('formatBlock', 'p')
    keep()
  })
  area.addEventListener('compositionend', keep)
  area.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && !asLink.disabled) { e.preventDefault(); openLink() }
  })
  area.addEventListener('paste', (e) => {
    e.preventDefault()
    const [rich, plain] = ['text/html', 'text/plain'].map(kind => e.clipboardData.getData(kind))
    if (!rich && !plain) { if (asPhoto && isStory) tell(told.dataset.picture); return }
    // An address, over some words, makes a link of them.
    const at = inside()
    const address = /^https:\/\/\S+$/.test(plain.trim()) && readLink(plain.trim()).value
    if (address && at && !at.collapsed && blockAt(at.startContainer) === blockAt(at.endContainer) && canLead({ words: at.toString(), to: address })) {
      put('createLink', address)
      at.collapse(false)
      return keep()
    }
    const got = allowed(rich ? partsIn(new page.DOMParser().parseFromString(rich, 'text/html').body) : [])
    const parts = got.length ? got : linesOf(plain).map(l => ({ kind: 'words', runs: [{ words: l }] }))
    if (parts.length === 1 && parts[0].kind === 'words') putRuns(parts[0].runs)
    else if (parts.length) {
      put('insertHTML', markup(drawn(parts)))
      // Those are copies of what was drawn, and have no pictures yet.
      for (const el of area.querySelectorAll('[data-photo]')) if (el.querySelector('img').hidden) dress(el)
    }
    keep()
  })

  // ---- in the place of the plain one

  const label = box.labels[0].textContent.trim()
  for (const el of [area, writing.querySelector('.writing-bar')]) el.setAttribute('aria-label', label)
  area.setAttribute('aria-describedby', (box.getAttribute('aria-describedby') || '').split(' ').filter(id => !id.startsWith('signs-')).join(' '))
  if (box.getAttribute('aria-invalid')) writing.classList.add('is-wrong')
  doc.getElementById(`signs-${box.name}`).hidden = true
  box.classList.add('writing-plain')
  box.setAttribute('aria-hidden', 'true')
  box.tabIndex = -1
  // A browser that has something to say of the plain one goes to it.
  box.addEventListener('focus', () => area.focus())
  box.addEventListener('input', () => { if (box.value !== wrote) fill() })
  page.addEventListener('pageshow', () => { if (box.value !== wrote) fill() })
  box.after(writing)
  // A press of a button leaves the caret where it is.
  writing.querySelector('.writing-bar').addEventListener('pointerdown', e => e.preventDefault())
  doc.addEventListener('selectionchange', follow)
  put('defaultParagraphSeparator', 'p')
  put('styleWithCSS', false)
  fill()
  light()

  WRITERS.set(box, {
    says: () => area.textContent,
    // To some of its words, counted in letters from its start.
    goTo(from) {
      const walk = doc.createTreeWalker(area, 4)
      let left = from
      let node = walk.nextNode()
      while (node && left > node.nodeValue.length) { left -= node.nodeValue.length; node = walk.nextNode() }
      area.focus({ preventScroll: true })
      if (!node) return
      doc.getSelection().collapse(node, left)
      node.parentElement.scrollIntoView({ block: 'center' })
    },
  })
}
