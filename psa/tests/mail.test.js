// Sending an email (server/mail.js). Resend is a stand-in here, and no
// test sends anything.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createMail } from '../server/mail.js'

const EMAIL = { id: 'an-id', to: ['psa@example.org'], replyTo: 'ottoline@example.org', subject: 'A subject', text: 'Some words' }

// Answers with each of these in turn: a status, a status and Resend's
// name for the fault, or something thrown.
function resend(...answers) {
  const asked = []
  const logged = []
  const ask = async (to, options) => {
    asked.push({ to, ...options })
    const answer = answers.shift()
    if (answer instanceof Error) throw answer
    const [status, name] = [answer].flat()
    return new Response(status === 200 ? '{"id":"x"}' : JSON.stringify({ statusCode: status, name, message: 'ottoline@example.org was refused, with re_invented' }), { status })
  }
  const mail = createMail({ key: 're_invented', from: 'PSA sport <sport@example.org>', ask, pause: 1, log: { error: (...w) => logged.push(w.join(' ')) } })
  return { mail, asked, logged }
}

test('an email is asked for as Resend wants it', async () => {
  const { mail, asked, logged } = resend(200)
  assert.equal(await mail.send(EMAIL), true)
  const [{ to, method, headers, body, redirect, signal }] = asked
  assert.deepEqual({ to, method, redirect }, { to: 'https://api.resend.com/emails', method: 'POST', redirect: 'error' })
  assert.ok(signal instanceof AbortSignal)
  assert.equal(headers.Authorization, 'Bearer re_invented')
  assert.equal(headers['Content-Type'], 'application/json')
  assert.equal(headers['Idempotency-Key'], 'an-id')
  assert.ok(headers['User-Agent'])
  assert.deepEqual(JSON.parse(body), { from: 'PSA sport <sport@example.org>', to: ['psa@example.org'], subject: 'A subject', text: 'Some words', reply_to: 'ottoline@example.org', headers: { 'X-Entity-Ref-ID': 'an-id' } })
  assert.deepEqual(logged, [])
  // One with nobody to reply to says nothing about it.
  const other = resend(200)
  await other.mail.send({ ...EMAIL, replyTo: null })
  assert.ok(!('reply_to' in JSON.parse(other.asked[0].body)))
})

test('there is no email without a key and someone for it to be from', () => {
  assert.equal(createMail({ key: null, from: 'a@example.org' }), null)
  assert.equal(createMail({ key: 're_invented', from: null }), null)
})

test('what may pass is tried once more, and is the same to the letter', async () => {
  const away = Object.assign(new TypeError('fetch failed'), { cause: { code: 'ECONNRESET' } })
  for (const first of [500, 503, [429, 'rate_limit_exceeded'], [409, 'concurrent_idempotent_requests'], away]) {
    const { mail, asked, logged } = resend(first, 200)
    assert.equal(await mail.send(EMAIL), true)
    assert.equal(asked.length, 2)
    assert.equal(asked[0].body, asked[1].body)
    assert.equal(asked[0].headers['Idempotency-Key'], asked[1].headers['Idempotency-Key'])
    assert.deepEqual(logged, [])
  }
  const twice = resend(500, 500, 200)
  assert.equal(await twice.mail.send(EMAIL), false)
  assert.equal(twice.asked.length, 2)
})

test('what will not pass is not tried again', async () => {
  for (const no of [[400, 'validation_error'], [401, 'missing_api_key'], [403, 'validation_error'], [422, 'invalid_parameter'], [429, 'daily_quota_exceeded'], [409, 'invalid_idempotent_request']]) {
    const { mail, asked } = resend(no, 200)
    assert.equal(await mail.send(EMAIL), false, no.join(' '))
    assert.equal(asked.length, 1, no.join(' '))
  }
})

test('the log says what kind of fault it was, and nothing of the email or the key', async () => {
  const slow = new DOMException('The operation was aborted due to timeout', 'TimeoutError')
  for (const [answers, words] of [
    [[[403, 'validation_error']], '403 validation_error'],
    [[[422, 'Something about ottoline@example.org']], '422'],
    [[500, 500], '500'],
    [[slow, slow], 'TimeoutError'],
  ]) {
    const { mail, logged } = resend(...answers)
    assert.equal(await mail.send(EMAIL), false)
    assert.deepEqual(logged, [`An email could not be sent: ${words}`])
  }
})
