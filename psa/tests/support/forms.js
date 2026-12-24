// For testing the forms: a stand-in for the email, so that no test sends
// one, and a visitor who fills a form in as a browser would.

// What it was asked to send is kept. works is whether it does.
export function standInMail() {
  const box = { sent: [], tried: [], works: true }
  box.mail = {
    async send(email) {
      box.tried.push(email)
      if (box.works) box.sent.push(email)
      return box.works
    },
  }
  return box
}

export const TYPED = {
  '/about': { name: 'Ottoline Penhaligon', email: 'ottoline@example.org', message: "I'd like to help with the \"marmalade\" stall.\n\nWho should I ask?" },
  '/events': { name: 'Ottoline Penhaligon', email: 'ottoline@example.org', help: ['Sports Day', 'Introductions to businesses and sponsors'] },
  '/become-a-member': { name: 'Peregrine Quill', email: 'peregrine.quill@example.org', subscription: 'Alumni', connection: 'Old Wymondhamian' },
  '/business-supporters': { business: "Quince & Daughters' Umbrellas", web: 'quince.example.org', name: 'Leocadia Quince', email: 'leocadia@example.org', towards: 'Cricket covers' },
  '/pave-the-pavilion': { name: 'Leocadia Quince', email: 'leocadia@example.org', slab: 'A team or a House' },
  '/old-wymondhamians': { name: 'Peregrine Quill', email: 'peregrine.quill@example.org', years: '1971 to 1978', wish: 'Share a memory or photograph' },
}

const plain = (s) => s.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')

// What is in the boxes of the form on a page, to the letter. Those that
// are ticked are a list.
//   which   the start of the one that is meant, if it is not the first
export function boxesOf(page, which = '<form class="form') {
  const from = page.indexOf(which)
  if (from < 0) return null
  const form = page.slice(from, page.indexOf('</form>', from))
  const boxes = {}
  for (const [tag] of form.matchAll(/<input\b[^>]*>/g)) {
    const [name, value] = [/ name="([^"]*)"/, / value="([^"]*)"/].map(r => plain(tag.match(r)?.[1] ?? ''))
    if (/ type="radio"/.test(tag)) { if (/ checked/.test(tag)) boxes[name] = value } else if (!/ type="checkbox"/.test(tag)) boxes[name] = value
    else boxes[name] = [...boxes[name] || [], ...(/ checked/.test(tag) ? [value] : [])]
  }
  for (const [, name, words] of form.matchAll(/<textarea\b[^>]* name="([^"]*)"[^>]*>([\s\S]*?)<\/textarea>/g)) boxes[name] = plain(words)
  for (const [, name, inside] of form.matchAll(/<select\b[^>]* name="([^"]*)"[^>]*>([\s\S]*?)<\/select>/g)) {
    const options = [...inside.matchAll(/<option value="([^"]*)"( selected)?>/g)]
    boxes[name] = plain((options.find(o => o[2]) || options[0])?.[1] ?? '')
  }
  return boxes
}

// Sends a form's boxes to an address, as a browser on this site would.
export async function sendForm(site, to, boxes, headers = {}) {
  const res = await site.get(to, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded', 'sec-fetch-site': 'same-origin', ...headers },
    body: new URLSearchParams(Object.entries(boxes).flatMap(([name, value]) => [value].flat().map(v => [name, v]))).toString(),
  })
  return { res, status: res.status, page: await res.text() }
}
