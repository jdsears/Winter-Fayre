// The pavilion's terrace: pressing a slab shows how it would look in
// gold, and says which one it is. One at a time, and it is forgotten when
// the page is left. A slab that has been bought is gold already, and says
// whose it is.

export function startSlabs(root, doc = root.ownerDocument) {
  const [name, words] = ['[data-slab-name]', '[data-slab-words]'].map(q => doc.querySelector(q))
  let picked = null
  for (const slab of root.querySelectorAll('[data-slab]')) slab.disabled = false
  root.addEventListener('click', (e) => {
    const slab = e.target.closest('[data-slab]')
    if (!slab) return
    picked?.setAttribute('aria-pressed', 'false')
    const same = slab === picked
    picked = null
    if ('gold' in slab.dataset) {
      name.textContent = slab.dataset.slab
      words.textContent = slab.dataset.gold ? `Gold already: ${slab.dataset.gold}.` : 'Gold already.'
    } else if (same) {
      name.textContent = 'Pick a slab'
      words.textContent = 'Press any of them to see how yours would look.'
    } else {
      picked = slab
      slab.setAttribute('aria-pressed', 'true')
      name.textContent = slab.dataset.slab
      words.textContent = 'This is how it would look with your mark on it.'
    }
    root.dispatchEvent(new CustomEvent('slab', { detail: slab }))
  })
}
