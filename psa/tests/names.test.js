// The check for award winners' names (tools/names.mjs), with invented
// people only.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { csvRow, peopleIn, holdsAny } from '../tools/names.mjs'
import { INVENTED } from './support/invented.js'

const [ada, bertie] = INVENTED

test('a row is read with its quoted values whole', () => {
  assert.deepEqual(csvRow('2026,"Cup, the big one",Netball,"She said ""yes""",x'), ['2026', 'Cup, the big one', 'Netball', 'She said "yes"', 'x'])
  assert.deepEqual(csvRow('a,,b,'), ['a', '', 'b', ''])
})

test('people are found among the winners, and teams are not taken for people', () => {
  const csv = `\uFEFFyear,award,category,detail,winner\r\n2025,Player,Cup,Netball,${ada}\r\n2026,Player,Cup,Netball,${bertie}\r\n2026,Player,Cup,Rugby,${ada}\r\n2026,Team,Shield,,1st XV Rugby\r\n2026,Team,Shield,,Year 7 Football\r\n`
  assert.deepEqual(peopleIn(csv), [ada, bertie])
  assert.throws(() => peopleIn('year,award\n2026,Cup'), /winner/)
})

test('a name is found with or without its full stop, and not inside a longer word', () => {
  assert.equal(holdsAny(`Well played ${ada} and the team`, INVENTED), true)
  assert.equal(holdsAny(`Well played ${ada.slice(0, -1)}, again`, INVENTED), true)
  assert.equal(holdsAny('Ada Quill wrote the report', INVENTED), false)
  assert.equal(holdsAny('McAda Q and A', INVENTED), false)
  assert.equal(holdsAny('Nothing here', INVENTED), false)
  assert.equal(holdsAny('', INVENTED), false)
})
