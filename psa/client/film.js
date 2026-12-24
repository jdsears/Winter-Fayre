// A short silent film, over the photograph that is its still. It plays
// while it is on the screen and stops when it is not, so nothing of it is
// fetched by someone who never comes to it. Where movement is not
// welcome, or data is being saved, it waits to be asked. Its button stops
// it and starts it, and what the visitor last said is what happens. In a
// browser that cannot play it, or if it cannot be fetched, there is the
// photograph and no button.
//
// Without this the page has the still, with the browser's own controls.

export function startFilm(box, { calm = false, saving = false, win = globalThis.window } = {}) {
  const video = box.querySelector('video')
  const button = box.querySelector('[data-film-button]')
  const words = box.querySelector('[data-film-words]')
  if (!win.IntersectionObserver) return
  let wanted = !calm && !saving
  let here = false
  const say = () => {
    box.classList.toggle('film-still', video.paused)
    words.textContent = video.paused ? 'Play the film' : 'Stop the film'
  }
  function settle() {
    if (!wanted || !here) return video.pause()
    // A phone that is saving its battery may refuse until it is pressed.
    return Promise.resolve(video.play()).catch((err) => {
      if (err?.name !== 'AbortError') wanted = false
      say()
    })
  }
  // This is said of the film's address and not of the element that plays
  // it, which would go on waiting for another.
  video.querySelector('source').addEventListener('error', () => {
    wanted = false
    video.pause()
    button.hidden = true
  })
  video.controls = false
  button.hidden = false
  for (const told of ['play', 'pause']) video.addEventListener(told, say)
  button.addEventListener('click', () => { wanted = video.paused; settle() })
  new win.IntersectionObserver((entries) => { here = entries.at(-1).isIntersecting; settle() }, { threshold: 0.35 }).observe(video)
  say()
}
