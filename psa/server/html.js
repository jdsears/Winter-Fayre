// Words made safe for a page.
//
// Pages are written with the html tag below. Whatever is put into one is
// escaped unless it is itself something the html tag made, so a value
// typed by a visitor or an editor can only ever come out as plain text.
// There is no way round it but raw(), which is for the site's own fixed
// drawings and nothing else.

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
export const escape = (value) => String(value).replace(/[&<>"']/g, c => ESCAPES[c])

class Html {
  constructor(text) { this.text = text }
  toString() { return this.text }
}

const part = (value) => {
  if (value === null || value === undefined || value === false || value === true) return ''
  if (value instanceof Html) return value.text
  if (Array.isArray(value)) return value.map(part).join('')
  return escape(value)
}

export function html(strings, ...values) {
  let out = strings[0]
  for (let i = 0; i < values.length; i++) out += part(values[i]) + strings[i + 1]
  return new Html(out)
}

// The site's own fixed markup, written in the code and never from a value.
export const raw = (text) => new Html(String(text))

// Only a full https address may be linked to from what an editor types.
export function httpsOnly(value) {
  try {
    const url = new URL(String(value))
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null
  } catch {
    return null
  }
}
