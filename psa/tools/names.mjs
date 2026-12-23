// Is any award winner's name in this repository, or in the messages of
// the commits not yet on main? Run it before a push, if you have the
// awards file John keeps:
//
//   node tools/names.mjs <path to the awards file>
//
// The file is never copied here, and no name is ever printed: only how
// many were looked for, and which files hold a match.

import { execFileSync } from 'node:child_process'
import { readFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const REPOSITORY = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')

// A row of a CSV file, with quoted values allowed.
export function csvRow(line) {
  const out = []
  let value = ''
  let quoted = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (quoted && c === '"' && line[i + 1] === '"') { value += '"'; i++ } else if (c === '"') quoted = !quoted
    else if (c === ',' && !quoted) { out.push(value); value = '' } else value += c
  }
  out.push(value)
  return out.map(v => v.trim())
}

// The people in an awards file: a first name and an initial. Teams are
// winners too, and are not people.
export function peopleIn(csv) {
  const [head, ...rows] = csv.replace(/^\uFEFF/, '').split(/\r?\n/).filter(l => l.trim()).map(csvRow)
  const at = head.map(h => h.toLowerCase()).indexOf('winner')
  if (at < 0) throw new Error('The file has no column called winner.')
  const names = rows.map(r => r[at] || '').filter(n => /^\S+ (?:Mc|Mac|O['\u2019])?[A-Z]\.?$/.test(n))
  return [...new Set(names)]
}

// Whether a text holds any of the names, with or without the full stop.
export function holdsAny(text, names) {
  return names.some((n) => {
    const bare = n.replace(/\.$/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    return new RegExp(`(?<![\\p{L}])${bare}(?![\\p{L}'\u2019])`, 'u').test(text)
  })
}

function main() {
  const file = process.argv[2]
  if (!file || !existsSync(file)) {
    console.error('Give the path to the awards file, which is kept outside the repository.')
    process.exit(2)
  }
  if (!path.relative(REPOSITORY, path.resolve(file)).startsWith('..')) {
    console.error('The awards file is inside the repository. Move it out before anything else.')
    process.exit(1)
  }
  const names = peopleIn(readFileSync(file, 'utf8'))
  const git = (...args) => execFileSync('git', ['-C', REPOSITORY, ...args], { encoding: 'utf8', maxBuffer: 1 << 28 })
  const files = git('ls-files', '--cached', '--others', '--exclude-standard', '-z').split('\0').filter(Boolean)
  const found = files.filter(f => existsSync(path.join(REPOSITORY, f)) && holdsAny(readFileSync(path.join(REPOSITORY, f), 'utf8'), names))
  let messages = ''
  try { messages = git('log', '--format=%B', 'origin/main..HEAD') } catch { console.log('The commit messages were not looked at: main has not been fetched.') }
  if (holdsAny(messages, names)) found.push('a commit message')
  console.log(`${names.length} names looked for in ${files.length} files and the new commit messages.`)
  if (found.length) {
    console.error(`Found in: ${found.join(', ')}`)
    process.exit(1)
  }
  console.log('None is there.')
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
