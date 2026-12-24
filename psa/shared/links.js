// Addresses that someone has typed, for the site to link to. The server
// checks every one of them, and the box that a link is put in with
// (client/writing.js) says the same of it sooner.

// Only a full https address may be linked to from what an editor types.
export function httpsOnly(value) {
  try {
    const url = new URL(String(value))
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null
  } catch {
    return null
  }
}

// A web address as someone types it, which is seldom all of it: { value },
// or { wrong }, which is what to say of it.
export function readLink(text) {
  if (/^http:/i.test(text)) return { wrong: 'The site links only to safe addresses, which start with https. Please try this one with https.' }
  const whole = httpsOnly(/^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`)
  return whole && /^https:\/\/[^/]+\.[^/.]/.test(whole) ? { value: whole } : { wrong: 'That does not look like a web address. It should be like https://www.example.org.' }
}
