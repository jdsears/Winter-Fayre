// The service's settings (server/settings.js).

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { readSettings } from '../server/settings.js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const FULL = { NODE_ENV: 'production', PORT: '8080', SITE_ORIGIN: 'https://example.org/', DATABASE_URL: 'postgres://localhost/x', SESSION_SECRET: 'a long random value', PREVIEW_PASSWORD: ' an invented password ', RESEND_API_KEY: ' re_invented ', MAIL_FROM: 'PSA sport <sport@example.org>', FORMS_TO: 'one@example.org, two@example.org', OWNER_EMAIL: ' First@Example.org ', BUCKET_NAME: ' an-invented-bucket ', BUCKET_ENDPOINT: 'https://storage.example.org', BUCKET_REGION: 'auto', BUCKET_KEY_ID: 'an-invented-id', BUCKET_SECRET: 'an invented key\n', BEHOLD_FEED_URL: ' https://feeds.behold.so/AnInventedFeed00000 ' }

test('settings are read, and tidied where a slip is easy', () => {
  assert.deepEqual(readSettings(FULL), { production: true, port: 8080, origin: 'https://example.org', databaseUrl: 'postgres://localhost/x', previewPassword: 'an invented password', secret: 'a long random value', mailKey: 're_invented', mailFrom: 'PSA sport <sport@example.org>', formsTo: ['one@example.org', 'two@example.org'], bucket: { name: 'an-invented-bucket', endpoint: 'https://storage.example.org', region: 'auto', keyId: 'an-invented-id', key: 'an invented key' }, feed: 'https://feeds.behold.so/AnInventedFeed00000', ownerEmail: 'First@Example.org', problems: [] })
})

test('on Railway the site is as strict as it should be, even if a setting was forgotten', () => {
  const s = readSettings({ RAILWAY_ENVIRONMENT_NAME: 'an environment', RAILWAY_PUBLIC_DOMAIN: 'psa.example.org', DATABASE_URL: 'x' })
  assert.equal(s.production, true)
  assert.equal(s.origin, 'https://psa.example.org')
  assert.equal(readSettings({}).production, false)
})

test('the site\'s address is the one that was set, then Railway\'s, then this machine\'s', () => {
  assert.equal(readSettings({ ...FULL, RAILWAY_PUBLIC_DOMAIN: 'other.example.org' }).origin, 'https://example.org')
  assert.equal(readSettings({ PORT: '4000' }).origin, 'http://localhost:4000')
  const slip = readSettings({ ...FULL, SITE_ORIGIN: 'example.org', RAILWAY_PUBLIC_DOMAIN: 'psa.example.org' })
  assert.equal(slip.origin, 'https://psa.example.org')
  assert.match(slip.problems.join(), /SITE_ORIGIN is not a full address/)
})

test('an empty password is no password, and a short one is remarked on', () => {
  assert.equal(readSettings({ ...FULL, PREVIEW_PASSWORD: '   ' }).previewPassword, null)
  assert.match(readSettings({ ...FULL, PREVIEW_PASSWORD: 'short' }).problems.join(), /PREVIEW_PASSWORD is short/)
})

test('the site\'s email needs all three of its settings, and says which are not there', () => {
  const about = (env) => readSettings({ ...FULL, ...env }).problems.join('\n')
  assert.equal(about({}), '')
  assert.match(about({ RESEND_API_KEY: '' }), /^The site has no email yet, so its forms are not shown\. Still to be set: RESEND_API_KEY\.$/)
  assert.match(about({ RESEND_API_KEY: undefined, MAIL_FROM: ' ', FORMS_TO: undefined }), /Still to be set: RESEND_API_KEY, MAIL_FROM, FORMS_TO\.$/)
  assert.equal(readSettings({ ...FULL, MAIL_FROM: 'sport@example.org' }).mailFrom, 'sport@example.org')
  for (const slip of ['sport', 'PSA sport sport@example.org', 'PSA <sport@example>', '<a@example.org> <b@example.org>']) {
    const read = readSettings({ ...FULL, MAIL_FROM: slip })
    assert.equal(read.mailFrom, null, slip)
    assert.match(read.problems.join(), /MAIL_FROM is not an email address.*Still to be set: MAIL_FROM\./, slip)
  }
  const one = readSettings({ ...FULL, FORMS_TO: 'one@example.org, two' })
  assert.deepEqual(one.formsTo, ['one@example.org'])
  assert.match(one.problems.join(), /FORMS_TO has something in it that is not an email address/)
})

test('the storage for photographs needs all five of its settings, and says which are not there', () => {
  const read = (env) => { const { bucket, problems } = readSettings({ ...FULL, ...env }); return { bucket, said: problems.join('\n') } }
  for (const name of ['BUCKET_NAME', 'BUCKET_ENDPOINT', 'BUCKET_REGION', 'BUCKET_KEY_ID', 'BUCKET_SECRET']) {
    const { bucket, said } = read({ [name]: ' ' })
    assert.equal(bucket, null, name)
    assert.equal(said, `There is nowhere to keep photographs yet, so none can be added. Still to be set: ${name}.`)
  }
  for (const slip of ['storage.example.org', 'http://storage.example.org', 'https://storage.example.org/a-bucket', 'https://someone@storage.example.org']) {
    const { bucket, said } = read({ BUCKET_ENDPOINT: slip })
    assert.equal(bucket, null, slip)
    assert.match(said, /^BUCKET_ENDPOINT is not a full address.*\n.*Still to be set: BUCKET_ENDPOINT\.$/, slip)
    assert.doesNotMatch(said, /someone/)
  }
})

test('the list of posts from Instagram is asked for at Behold and nowhere else', () => {
  const read = (feed) => { const { feed: at, problems } = readSettings({ ...FULL, BEHOLD_FEED_URL: feed }); return { at, said: problems.join('\n') } }
  assert.deepEqual(read(''), { at: null, said: 'The latest posts from Instagram are not shown yet. Still to be set: BEHOLD_FEED_URL.' })
  for (const slip of ['https://feeds.example.org/AnInventedFeed00000', 'http://feeds.behold.so/AnInventedFeed00000', 'AnInventedFeed00000']) {
    const { at, said } = read(slip)
    assert.equal(at, null, slip)
    assert.match(said, /^BEHOLD_FEED_URL is not the address of a Behold feed/, slip)
    assert.ok(!said.includes(slip))
  }
})

test('a problem is said by the setting\'s name and never with its value', () => {
  const said = readSettings({ NODE_ENV: 'production', SITE_ORIGIN: 'a wrong value', PREVIEW_PASSWORD: 'tiny', MAIL_FROM: 'a wrong sender', FORMS_TO: 'a wrong inbox', OWNER_EMAIL: 'a wrong owner', BUCKET_ENDPOINT: 'a wrong address', BUCKET_SECRET: 'a wrong key', BEHOLD_FEED_URL: 'a wrong feed' }).problems.join('\n')
  for (const name of ['BEHOLD_FEED_URL', 'SITE_ORIGIN', 'DATABASE_URL', 'SESSION_SECRET', 'PREVIEW_PASSWORD', 'RESEND_API_KEY', 'MAIL_FROM', 'FORMS_TO', 'OWNER_EMAIL', 'BUCKET_ENDPOINT', 'BUCKET_NAME']) assert.ok(said.includes(name), name)
  assert.doesNotMatch(said, /a wrong|tiny/)
})

test('every setting the site reads is in .env.example, by name and with no value', () => {
  const example = readFileSync(path.join(ROOT, '.env.example'), 'utf8')
  const lines = example.split('\n').filter(l => l && !l.startsWith('#'))
  for (const l of lines) assert.match(l, /^[A-Z_]+=$/, l)
  const named = new Set(lines.map(l => l.slice(0, -1)))
  const files = readdirSync(path.join(ROOT, 'server'), { recursive: true }).filter(f => f.endsWith('.js')).map(f => `server/${f}`)
  const read = new Set([...files, 'tools/migrate.js'].flatMap(f => [...readFileSync(path.join(ROOT, f), 'utf8').matchAll(/\benv\.([A-Z_]+)/g)].map(m => m[1])))
  // Railway's own are not for anyone to set.
  for (const name of read) assert.ok(named.has(name) || name.startsWith('RAILWAY_'), `${name} is read and not in .env.example`)
  for (const name of named) assert.ok(read.has(name), `${name} is in .env.example and never read`)
})
