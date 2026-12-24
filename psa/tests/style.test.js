// The rules of the two stylesheets, the site's (client/site.css) and what
// the admin adds to it (client/admin.css): colours are set once, no words
// are small, and only place and see-through ever move.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (f) => readFileSync(path.join(ROOT, f), 'utf8')
const styles = (f) => read(f).replace(/\/\*[\s\S]*?\*\//g, '')
const site = styles('client/site.css')
const css = `${site}\n${styles('client/admin.css')}`
const [, set] = /:root\s*\{([\s\S]*?)\n\}/.exec(site)
const rest = css.replace(set, '')
const scriptsIn = (dir) => readdirSync(path.join(ROOT, dir)).filter(f => /(?<!\.test)\.js$/.test(f)).map(f => `${dir}/${f}`)

// From John's brief of 23 December 2026.
const AGREED = { purple: '#633053', deep: '#4d2341', foot: '#45213b', panel: '#6e3a5e', gold: '#d6b36a', pale: '#e8cf95', cream: '#f7f3ee', muted: '#574454' }

test('the College colours are the agreed ones, each set once', () => {
  for (const [name, colour] of Object.entries(AGREED)) assert.match(set, new RegExp(`--${name}: ${colour};`))
  const named = [...set.matchAll(/--([a-z-]+): #/g)].map(m => m[1])
  assert.equal(new Set(named).size, named.length)
})

test('no colour is written anywhere but in that list', () => {
  assert.doesNotMatch(rest, /#[0-9a-f]{3,8}\b(?![^{]*\{)|\brgba?\(|\bhsla?\(|\boklch\(/i)
  assert.doesNotMatch(rest, /(?:color|background|fill|stroke|border(?:-color)?):\s*(?:white|black|gold|purple|red|green|blue|gr[ae]y)\b/i)
  // The one the pages themselves need, for a browser's own bar.
  const pages = ['server/site.js', ...scriptsIn('server/render'), ...scriptsIn('server/render/admin')]
  for (const f of pages) {
    const found = read(f).match(/#[0-9a-f]{6}\b/gi) || []
    assert.deepEqual(found, f === 'server/site.js' ? ['#633053'] : [], f)
  }
})

test('every colour that is used is one that is set, and none but the agreed ones is left over', () => {
  const made = new Set([...set.matchAll(/--([a-z-]+):/g)].map(m => m[1]))
  const used = new Set([...css.matchAll(/var\(--([a-z-]+)/g)].map(m => m[1]))
  const local = new Set([...rest.matchAll(/--([a-z-]+):/g)].map(m => m[1]))
  for (const name of used) assert.ok(made.has(name) || local.has(name), `--${name}`)
  for (const name of made) assert.ok(used.has(name) || name in AGREED, `--${name} is set and never used`)
})

test('no words are under 14 pixels, and the page\'s own are at least 16', () => {
  const sizes = [...css.matchAll(/font(?:-size)?:[^;}]*?(\d+(?:\.\d+)?)px/g)].map(m => Number(m[1]))
  assert.ok(sizes.length > 20)
  for (const s of sizes) assert.ok(s >= 14, `${s}px`)
  assert.match(css, /body \{[^}]*font: 400 17px/)
  assert.match(css, /\.field input[^{]*\{[^}]*font: 400 16px/)
})

test('only place and see-through move, and only where movement is welcome', () => {
  for (const [, name, body] of css.matchAll(/@keyframes ([a-z-]+) \{((?:[^{}]*\{[^{}]*\})*)\s*\}/g)) {
    const moved = [...body.matchAll(/([a-z-]+):/g)].map(m => m[1])
    for (const m of moved) assert.ok(['transform', 'opacity'].includes(m), `${name} moves ${m}`)
  }
  const welcome = /@media \(prefers-reduced-motion: no-preference\) \{([\s\S]*?)\n\}/.exec(css)[1]
  assert.doesNotMatch(css.replace(welcome, ''), /\banimation(?:-name)?:/)
  // An easing curve has commas of its own, so those are taken out first.
  for (const [, what] of css.matchAll(/transition: ([^;}]+)/g)) for (const part of what.replace(/\([^)]*\)/g, '').split(',')) assert.match(part.trim(), /^(transform|opacity|none)\b/)
})

test('nothing is asked of another site', () => {
  assert.doesNotMatch(css, /https?:|@import|url\((?!'\.\/fonts\/)/)
})

test('nothing is left in it that no page uses', () => {
  const names = new Set([...css.replace(/\{[^{}]*\}/g, '{}').matchAll(/\.([a-z][a-z0-9-]*)/g)].map(m => m[1]))
  assert.ok(names.size > 100)
  const drawn = ['server/words.js', ...['server/render', 'server/render/admin', 'client', 'client/terrace', 'client/walk'].flatMap(scriptsIn)].map(read).join('\n')
  const words = new Set(drawn.match(/[a-z][a-z0-9-]*/g))
  assert.deepEqual([...names].filter(n => !words.has(n)), [])
})
