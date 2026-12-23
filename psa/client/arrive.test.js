import { expect, test } from 'vitest'
import { justArrived } from './arrive.js'

const HERE = 'https://example.org'

test('someone who came from elsewhere, or from nowhere, has just arrived', () => {
  for (const from of ['', 'https://www.instagram.com/', 'http://example.org/about', 'https://sub.example.org/', 'not an address']) expect(justArrived(from, HERE)).toBe(true)
})

test('someone on their way round the site has not', () => {
  for (const from of ['https://example.org/', 'https://example.org/about?x=1']) expect(justArrived(from, HERE)).toBe(false)
})
