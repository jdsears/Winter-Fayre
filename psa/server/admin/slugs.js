// The last part of the address of something with a page of its own, made
// from what it is called: "A cup of tea: how it's made" is at
// a-cup-of-tea-how-its-made.

export const slugFrom = (text) => text.normalize('NFKD').replace(/[\u0300-\u036f'\u2019]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60).replace(/^-+|-+$/g, '') || 'entry'

// Whether an address says nothing that the words do not: it is all of
// them, or how they begin, or either with the number that tells it from
// another like it.
export function fits(slug, text) {
  const whole = slugFrom(text)
  return whole === slug || whole.startsWith(`${slug}-`) || (slug.startsWith(`${whole}-`) && /^\d+$/.test(slug.slice(whole.length + 1)))
}
