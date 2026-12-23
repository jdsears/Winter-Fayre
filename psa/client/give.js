// The two calculators: a gift every month, and what Gift Aid and an
// employer can add to any gift. They do sums on the page and nothing
// else. What someone types or chooses is sent nowhere and kept nowhere.
//
// The page is drawn with an example already worked out, so all there is
// to do is work it out again when something changes.

import { pounds, readSum, worth } from '../shared/giving.js'

// How wide a sum has to be drawn, so that a very large one still fits.
export const sizeOf = (words) => (words.length > 12 ? 'longest' : words.length > 7 ? 'long' : 'usual')

function write(el, words) {
  if (el.textContent === words) return
  el.textContent = words
  el.dataset.size = sizeOf(words)
}

// A gift every month, and what it comes to in a year.
export function startMonthly(root) {
  const [aid, each, year, enter] = ['[data-gift-aid]', '[data-each]', '[data-year]', '[data-enter]'].map(q => root.querySelector(q))
  const work = () => {
    const gift = Number(root.querySelector('[name=amount]:checked')?.value) || 0
    const { total } = worth(gift, { giftAid: aid.checked })
    write(each, pounds(total))
    write(year, pounds(total * 12))
    write(enter, pounds(gift))
  }
  root.addEventListener('change', work)
  // A browser that goes back to a page puts back what was chosen on it.
  work()
}

// Any gift, and each part of what sport receives with a bar as long as
// its share.
export function startDouble(root) {
  const [typed, aid, matched, total] = ['[data-gift]', '[data-gift-aid]', '[data-matched]', '[data-total]'].map(q => root.querySelector(q))
  const parts = ['gift', 'aid', 'match'].map(key => ({ key, sum: root.querySelector(`[data-part=${key}]`), bar: root.querySelector(`[data-bar=${key}]`) }))
  const work = () => {
    const comes = worth(readSum(typed.value), { giftAid: aid.checked, matched: matched.checked })
    for (const { key, sum, bar } of parts) {
      write(sum, pounds(comes[key]))
      bar.style.transform = `scaleX(${comes.total ? comes[key] / comes.total : 0})`
    }
    write(total, pounds(comes.total))
  }
  root.addEventListener('input', work)
  root.addEventListener('change', work)
  for (const button of root.querySelectorAll('[data-sum]')) button.addEventListener('click', () => { typed.value = button.dataset.sum; work() })
  work()
}

// Copies the words of the ready-made email, and says so on the button.
export function startCopy(button, { doc = globalThis.document, clipboard = globalThis.navigator?.clipboard } = {}) {
  const said = button.querySelector('[data-copy-words]')
  if (!clipboard) { button.hidden = true; return }
  button.addEventListener('click', async () => {
    const words = [...doc.querySelector(button.dataset.copy).children].map(p => p.textContent).join('\n\n')
    try {
      await clipboard.writeText(words)
      said.textContent = 'Copied'
    } catch {
      said.textContent = 'Please copy it by hand'
    }
  })
}
