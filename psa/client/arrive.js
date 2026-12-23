// Whether someone has just come to the site, rather than from another of
// its pages. The browser says where they came from, so nothing has to be
// kept on their device to know.

export function justArrived(referrer, origin) {
  if (!referrer) return true
  try {
    return new URL(referrer).origin !== origin
  } catch {
    return true
  }
}
