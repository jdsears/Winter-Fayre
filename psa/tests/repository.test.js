// What this folder, and the repository round it, may and may not hold
// (CLAUDE.md), checked.
//
//   No secret.
//   Nothing from the design pack, which is kept outside the repository.
//   No one written as the awards write a pupil, a first name and an
//   initial, but the people invented for these tests.
//   No picture, film, 3D model or font that ASSETS.md does not list.
//   Nothing here reaches outside this folder, which is all Railway is given.
//   The writing rules: no dashes, no spaced hyphens, no exclamation marks
//   in the documents, no model names.
//
// The arcade's safety test does not read this folder, so these stand in
// its place here.

import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { INVENTED } from './support/invented.js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const REPOSITORY = path.resolve(ROOT, '..')
const SKIP = new Set(['node_modules', 'dist', '.git', 'screenshots'])

function files(dir) {
  const out = []
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue
    const full = path.join(dir, name)
    if (statSync(full).isDirectory()) out.push(...files(full))
    else out.push(full)
  }
  return out
}
const TEXT = /\.(js|mjs|cjs|json|md|sql|css|html|svg|txt|yml|toml|py)$|^\.env\.example$|^\.gitignore$/
const isText = (f) => TEXT.test(path.basename(f)) && path.basename(f) !== 'package-lock.json'
const read = (f) => readFileSync(f, 'utf8')
const here = (f) => path.relative(REPOSITORY, f)

describe('what is kept here', () => {
  test('no secret: no .env, no key, and no database address with a password in it', () => {
    for (const f of files(ROOT)) {
      assert.notEqual(path.basename(f), '.env', here(f))
      if (!isText(f)) continue
      const src = read(f)
      assert.ok(!/-----BEGIN [A-Z ]*PRIVATE KEY-----|\bsk-[A-Za-z0-9]{20,}|\bAKIA[0-9A-Z]{16}\b|\bre_[A-Za-z0-9]{8,}_[A-Za-z0-9]{12,}/.test(src), here(f))
      for (const m of src.matchAll(/postgres(?:ql)?:\/\/[^\s:@/'"`]+:[^\s@'"`]+@([^\s:/'"`]+)/g)) {
        assert.match(m[1], /^(localhost|127\.0\.0\.1)$/, `${here(f)} holds a database address with a password`)
      }
    }
  })

  test('nothing from the design pack is anywhere in the repository', () => {
    for (const f of files(REPOSITORY)) {
      const rel = here(f)
      assert.ok(!/\.dc\.html$|\.csv$|(^|\/)canvas\.json$/i.test(rel), rel)
      assert.ok(!rel.split(path.sep).includes('private'), rel)
    }
  })

  test('no one is written as the awards write a pupil, but the people invented here', () => {
    const written = /(?<!\p{L})\p{Lu}[\p{Ll}'\u2019]+(?:-\p{Lu}\p{Ll}+)? (?:Mc|Mac|O['\u2019])?\p{Lu}\.(?![\p{L}\p{N}])/gu
    for (const f of files(REPOSITORY).filter(isText)) {
      // The file and how many, never the name itself: this is printed in public.
      const others = [...read(f).matchAll(written)].filter(m => !INVENTED.includes(m[0]))
      assert.equal(others.length, 0, `${here(f)} holds ${others.length} that are not in tests/support/invented.js`)
    }
  })

  test('every picture, film, 3D model and font is listed in ASSETS.md', () => {
    const listed = read(path.join(ROOT, 'ASSETS.md'))
    for (const f of files(ROOT)) {
      if (!/\.(jpe?g|png|gif|webp|avif|heic|bmp|tiff?|svg|ico|mp4|mov|webm|m4v|mp3|wav|ogg|m4a|glb|gltf|blend|woff2?|ttf|otf)$/i.test(f)) continue
      const rel = path.relative(ROOT, f)
      assert.ok(listed.includes(`\`${rel}\``), `${rel} is not listed in ASSETS.md`)
    }
  })
})

describe('Railway is given this folder alone', () => {
  test('nothing here is brought in from outside it', () => {
    for (const f of files(ROOT).filter(f => /\.(js|mjs|cjs)$/.test(f))) {
      const src = read(f)
      for (const m of src.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)(['"])(\.{1,2}\/[^'"]*)\1/g)) {
        const to = path.resolve(path.dirname(f), m[2])
        assert.ok(to.startsWith(ROOT + path.sep), `${here(f)} brings in ${m[2]}`)
      }
    }
  })

  test('there is no Railway file here: its settings are in the service itself', () => {
    for (const name of ['railway.toml', 'railway.json', '.railway']) assert.ok(!existsSync(path.join(ROOT, name)), name)
  })
})

describe('the writing rules', () => {
  // Written by their parts, so that this file holds none of them itself.
  const DASHES = new RegExp(`[${String.fromCharCode(0x2013, 0x2014)}]`)
  const MODEL = new RegExp(['cla', 'ude-(?:opus|sonnet|haiku|fable|mythos|instant|[0-9])'].join(''), 'i')
  // A spaced hyphen that is not a score ("2 - 2").
  const spacedHyphen = (s) => [...s.matchAll(/(\S?)\s+-\s+(\S?)/g)].some(m => !(/\d/.test(m[1]) && /\d/.test(m[2])))

  test('no em or en dash, and no model names, in anything written here', () => {
    for (const f of files(ROOT).filter(isText)) {
      assert.ok(!DASHES.test(read(f)), here(f))
      assert.ok(!MODEL.test(read(f)), here(f))
    }
  })

  test('no spaced hyphen in comments or documents, and no exclamation mark in documents', () => {
    for (const f of files(ROOT)) {
      const md = f.endsWith('.md')
      if (!md && !/\.(js|mjs|cjs)$/.test(f)) continue
      read(f).split('\n').forEach((line, i) => {
        const words = md ? line.replace(/^\s*(?:[-*]|\d+\.)\s+/, '').replace(/`[^`]*`/g, '') : /^\s*\/\//.test(line) ? line : ''
        assert.ok(!spacedHyphen(words), `${here(f)}:${i + 1}`)
        if (md) assert.ok(!words.includes('!'), `${here(f)}:${i + 1}`)
      })
    }
  })
})
