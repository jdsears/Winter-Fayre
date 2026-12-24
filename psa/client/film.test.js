// The film on a page (film.js), with a stand-in for the page it is on.

import { expect, test } from 'vitest'
import { startFilm } from './film.js'

const happens = (type) => new Event(type)
const soon = () => new Promise(resolve => { setTimeout(resolve) })

// A film, and a browser that says when it has come on to the screen.
//   refuses   whether the browser will not play it until it is pressed
function start({ refuses = false, watches = true, ...asked } = {}) {
  const has = new Set()
  const source = new EventTarget()
  const video = Object.assign(new EventTarget(), {
    paused: true, controls: true, asks: 0, querySelector: () => source,
    async play() {
      video.asks += 1
      if (refuses) throw Object.assign(new Error('Not yet'), { name: 'NotAllowedError' })
      if (video.paused) { video.paused = false; video.dispatchEvent(happens('play')) }
    },
    pause() { if (!video.paused) { video.paused = true; video.dispatchEvent(happens('pause')) } },
  })
  const button = Object.assign(new EventTarget(), { hidden: true })
  const words = { textContent: 'Stop the film' }
  const box = { classList: { toggle: (name, on) => { if (on) has.add(name); else has.delete(name) } }, querySelector: what => ({ video, '[data-film-button]': button, '[data-film-words]': words })[what] }
  let seen
  const win = watches ? { IntersectionObserver: class { constructor(tell) { seen = tell } observe() {} } } : {}
  startFilm(box, { win, ...asked })
  return {
    video, button, words, has,
    async comes(isIntersecting) { seen([{ isIntersecting: !isIntersecting }, { isIntersecting }]); await soon() },
    async press() { button.dispatchEvent(happens('click')); await soon() },
    async fails() { source.dispatchEvent(happens('error')); await soon() },
    allow() { refuses = false },
  }
}

test('it plays while it is on the screen, and is not asked for before', async () => {
  const at = start()
  expect([at.video.controls, at.button.hidden, at.video.asks, at.words.textContent]).toEqual([false, false, 0, 'Play the film'])
  await at.comes(true)
  expect([at.video.paused, at.words.textContent, [...at.has]]).toEqual([false, 'Stop the film', []])
  await at.comes(false)
  expect([at.video.paused, at.words.textContent, [...at.has]]).toEqual([true, 'Play the film', ['film-still']])
  await at.comes(true)
  expect(at.video.paused).toBe(false)
})

test('someone who stops it is not played it again until they ask', async () => {
  const at = start()
  await at.comes(true)
  await at.press()
  expect([at.video.paused, at.words.textContent]).toEqual([true, 'Play the film'])
  await at.comes(false)
  await at.comes(true)
  expect(at.video.paused).toBe(true)
  await at.press()
  expect(at.video.paused).toBe(false)
})

test('it waits to be asked where movement is not welcome, or data is being saved', async () => {
  for (const asked of [{ calm: true }, { saving: true }]) {
    const at = start(asked)
    await at.comes(true)
    expect([at.video.asks, at.words.textContent]).toEqual([0, 'Play the film'])
    await at.press()
    expect(at.video.paused).toBe(false)
  }
})

test('a phone that will not play it by itself has the button', async () => {
  const at = start({ refuses: true })
  await at.comes(true)
  expect([at.video.paused, at.words.textContent, at.button.hidden]).toEqual([true, 'Play the film', false])
  await at.comes(false)
  await at.comes(true)
  expect(at.video.asks).toBe(1)
  at.allow()
  await at.press()
  expect(at.video.paused).toBe(false)
})

test('where it cannot be played there is the photograph, and no button', async () => {
  const at = start()
  await at.comes(true)
  await at.fails()
  expect([at.video.paused, at.button.hidden, [...at.has]]).toEqual([true, true, ['film-still']])
  await at.comes(false)
  await at.comes(true)
  expect([at.video.paused, at.video.asks]).toEqual([true, 1])
})

test("without the means to know when it is seen, it keeps the browser's own controls", () => {
  const at = start({ watches: false })
  expect([at.video.controls, at.button.hidden]).toEqual([true, true])
})
