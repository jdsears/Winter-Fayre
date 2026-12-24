// The box that a story is written in (writing.js, and panel.js, which
// opens it at some words), with stand-ins for what is in it. npm run check
// writes a story in a real browser.

import { test, expect } from 'vitest'
import { boxWith } from './panel.js'
import { startBrought, startGrow } from './desk.js'
import { partsIn } from './writing.js'
import { written } from '../shared/prose.js'

// Something as a browser has it: an element, what is said of it and what
// is in it. Words are words.
const words = nodeValue => ({ nodeType: 3, nodeName: '#text', nodeValue })
const el = (nodeName, more = {}, ...inside) => ({ nodeType: 1, nodeName: nodeName.toUpperCase(), getAttribute: name => more[name] ?? null, childNodes: inside.map(n => (typeof n === 'string' ? words(n) : n)) })
const pasted = (...inside) => written(partsIn(el('body', {}, ...inside)))
const inBox = (...inside) => written(partsIn(el('div', {}, ...inside), true))

test('what is in the box is kept as plain words, with a sign for each of the rest', () => {
  expect(inBox(
    el('p', {}, 'It did ', el('a', { href: '/about', 'data-to': '/about' }, 'happen'), '.'),
    el('h2', {}, 'Who came'),
    el('figure', { 'data-photo': '12' }, el('img', {}), el('figcaption', {}, 'The fields.', el('button', {}, 'Take it out'))),
    el('p', {}, el('br')),
    el('p', {}, 'Everyone', el('br'), 'and more.'),
  )).toBe('It did [happen](/about).\n\n## Who came\n\n[photo 12]\n\nEveryone\n\nand more.')
  // However a browser has divided it up.
  expect(inBox('One', el('div', {}, 'Two', el('div', {}, 'Three')), 'Four', el('span', {}, ' and five'))).toBe('One\n\nTwo\n\nThree\n\nFour and five')
  expect(inBox(el('h2', {}, 'A', el('br'), 'heading ', el('a', { href: '/about' }, 'here')))).toBe('## A heading here')
  expect(inBox(el('p', {}, el('br')))).toBe('')
})

test('what is pasted keeps its words, headings and safe links, and loses the rest', () => {
  expect(pasted(
    el('style', {}, 'p { color: red }'),
    el('h1', {}, 'The ', el('b', {}, 'day')),
    el('p', { style: 'color: red', onclick: 'x()' }, el('span', { style: 'font-size: 40px' }, 'It'), '\n   was ', el('i', {}, 'cold'), '.'),
    el('script', {}, 'alert(1)'),
    el('ul', {}, el('li', {}, 'Tea'), el('li', {}, el('span', { style: 'mso-list:Ignore' }, '\u00b7'), 'Cake')),
    el('table', {}, el('tr', {}, el('td', {}, 'Won'), el('td', {}, '3'))),
  )).toBe('## The day\n\nIt was cold.\n\nTea\n\nCake\n\nWon\n\n3')
  // Only a full https address leads anywhere. One to a page of wherever it
  // came from would lead to something else here.
  const link = href => pasted(el('p', {}, 'See ', el('a', { href }, 'this'), '.'))
  expect(link('https://example.org/x')).toBe('See [this](https://example.org/x).')
  for (const href of ['/about', 'about.html', 'http://example.org', 'javascript:alert(1)', 'mailto:a@example.org', '#there', '']) expect(link(href)).toBe('See this.')
  // Nor can anything pasted say that it is a photograph of the site's that
  // is not one's number.
  for (const id of ['x', '-1', '1.5', '', '1234567890']) expect(pasted(el('figure', { 'data-photo': id }, 'words'), el('p', {}, 'After.'))).toBe('After.')
})

test('some words of the page are found in the box that they came from', () => {
  const boxes = [{ value: "What it's for" }, { value: '' }, { value: 'One line.\n\nIt\u2019s for everyone who plays.' }, { value: 'every' }]
  const at = (said) => { const is = boxWith(boxes, said); return is && [boxes.indexOf(is.box), is.from] }
  // Its apostrophes are set as a printer sets them, and it may be in capitals.
  expect(at('WHAT IT\u2019S FOR')).toEqual([0, 0])
  expect(at('  everyone\n who ')).toEqual([2, 20])
  // All of a box is meant before a part of one.
  expect(at('every')).toEqual([3, 0])
  // What is on the page may say more than its box does.
  expect(at("Read: what it's for, and more")).toEqual([0, 0])
  for (const nothing of ['', ' \n', 'something else']) expect(at(nothing)).toBe(null)
})

test('a box is as tall as its words, in a browser that has to be told', () => {
  const box = (supports) => {
    const own = Object.assign(new EventTarget(), { style: {}, scrollHeight: 90, offsetHeight: 50, clientHeight: 47 })
    startGrow(own, { CSS: { supports: () => supports } })
    return own
  }
  expect(box(true).style).toEqual({})
  const told = box(false)
  expect(told.style.height).toBe('93px')
  told.scrollHeight = 140
  told.dispatchEvent(new Event('input'))
  expect(told.style.height).toBe('143px')
  // One that is folded away is left to be as tall as it was made.
  told.scrollHeight = 0
  told.dispatchEvent(new Event('input'))
  expect(told.style.height).toBe('')
})

test('a form that is brought into a page can be made ready to be sent again', () => {
  const button = { textContent: 'Add it', dataset: { sending: 'Adding it' } }
  const input = new EventTarget()
  const form = Object.assign(new EventTarget(), { dataset: { send: '15' }, querySelector: what => ({ 'input[type="file"]': input, '[data-sending]': button })[what] || null })
  const again = startBrought({ ownerDocument: { defaultView: {} }, querySelectorAll: what => (what === '[data-send]' ? [form] : []) })
  form.dispatchEvent(new Event('submit'))
  expect(button.textContent).toBe('Adding it')
  again()
  expect(button.textContent).toBe('Add it')
})
