// Sending an email, through Resend (https://resend.com/docs), which is
// asked with a plain fetch.
//
// An email is plain words. If it cannot be sent the answer is false, and
// whoever asked says so to the visitor. What is written in the log is the
// kind of fault and nothing else: never the words, who they are from or
// where they were going, and not what Resend says about it either, which
// may repeat an address.

// Resend's free plan takes a hundred emails in a day, and then no more
// until the next. So that a flood of messages, or of strangers asking for
// links, cannot leave nobody able to sign in, each has a share of the day
// and the rest is kept for whoever looks after the site. If the PSA comes
// to pay for more, these can be larger.
//   forms       messages from the public forms (forms.js)
//   strangers   links asked for from a browser that nobody has signed in
//               with before (admin/index.js)
export const A_DAY = { forms: 70, strangers: 20 }

const SEND = 'https://api.resend.com/emails'
const WAIT_MS = 7000

// key    Resend's, which need only be able to send
// from   who it is from, at a domain that has been verified with Resend
export function createMail({ key, from, ask = fetch, pause = 700, log = console }) {
  if (!key || !from) return null

  async function attempt(id, body) {
    try {
      const res = await ask(SEND, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${key}`, 'Content-Type': 'application/json', 'User-Agent': 'website/1.0', 'Idempotency-Key': id },
        body,
        redirect: 'error',
        signal: AbortSignal.timeout(WAIT_MS),
      })
      if (res.ok) return { sent: true }
      const { name = '' } = await res.json().catch(() => null) || {}
      const kind = /^[a-z_]{3,40}$/.test(name) ? ` ${name}` : ''
      // Worth another try: a fault of theirs, too many in one second, or
      // the first try still being dealt with.
      return { why: `${res.status}${kind}`, again: res.status >= 500 || name === 'rate_limit_exceeded' || name === 'concurrent_idempotent_requests' }
    } catch (err) {
      return { why: err.cause?.code || err.name, again: true }
    }
  }

  return {
    // id   the same for the same email, however often it is tried. Resend
    //      sends only one of any with the same id in a day, so trying
    //      again after an answer that never came cannot send it twice.
    async send({ id, to, subject, text, replyTo = null }) {
      const body = JSON.stringify({
        from,
        to,
        subject,
        text,
        ...(replyTo && { reply_to: replyTo }),
        // Gmail gathers emails that look alike under one another. Each of
        // these is from someone new, and should stand alone.
        headers: { 'X-Entity-Ref-ID': id },
      })
      let last = await attempt(id, body)
      if (last.again) {
        await new Promise(resolve => { setTimeout(resolve, pause) })
        last = await attempt(id, body)
      }
      if (!last.sent) log.error?.(`An email could not be sent: ${last.why}`)
      return Boolean(last.sent)
    },
  }
}
