// The menu. With no script, Menu is a link to the list of every page at
// the foot. Here it becomes a button that opens the same list in a panel
// under the header. The panel closes with Escape, by choosing a link, by
// pressing the button again, and by pressing anywhere outside it.

export function startMenu(doc) {
  const link = doc.querySelector('[data-menu]')
  const panel = doc.querySelector('[data-menu-panel]')
  if (!link || !panel) return null

  const button = doc.createElement('button')
  button.type = 'button'
  button.className = link.className
  button.setAttribute('aria-controls', panel.id)
  button.append(...link.childNodes)
  link.replaceWith(button)
  const words = button.querySelector('[data-menu-words]')

  function show(open) {
    panel.hidden = !open
    button.setAttribute('aria-expanded', String(open))
    if (words) words.textContent = open ? 'Close' : 'Menu'
  }
  const isOpen = () => !panel.hidden
  show(false)

  button.addEventListener('click', () => show(!isOpen()))
  panel.addEventListener('click', (e) => { if (e.target.closest('a')) show(false) })
  doc.addEventListener('click', (e) => { if (isOpen() && !e.target.closest('[data-top]')) show(false) })
  doc.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !isOpen()) return
    show(false)
    button.focus()
  })
  return { button, show, isOpen }
}
