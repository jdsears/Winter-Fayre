// Where the photographs and film are kept: a private storage bucket on
// Railway, which is asked for things in the way Amazon's S3 is. Nobody
// but the site can read it, so the site fetches what is wanted and gives
// it to visitors itself (index.js).
//
// A file is at https://<bucket>.<endpoint>/<its name>, as Railway has it.

import { AwsClient } from 'aws4fetch'

// The bucket did not answer, or would not. What it said is not repeated:
// only the kind of fault goes in a log.
export class Away extends Error {
  constructor(kind) { super('The storage could not be reached'); this.code = `STORAGE_${kind}` }
}

const wait = (ms) => new Promise(resolve => { setTimeout(resolve, ms) })
// How long it has to answer, for a picture and for a film.
const PATIENCE = { short: 20 * 1000, long: 5 * 60 * 1000 }

// name, endpoint, region, keyId, key   from Railway (../settings.js)
export function createBucket({ name, endpoint, region, keyId, key }, { fetch = globalThis.fetch, pause = 400, patience: { short, long } = PATIENCE } = {}) {
  const at = new URL(endpoint)
  at.hostname = `${name}.${at.hostname}`
  const signer = new AwsClient({ accessKeyId: keyId, secretAccessKey: key, service: 's3', region })

  // Asks up to three times, since a moment's trouble is soon over. None
  // of these does any harm by being done twice.
  async function ask(file, { method = 'GET', body, headers = {}, patience = short, takes = [] }) {
    for (let go = 1; ; go++) {
      let kind
      try {
        // The limit is given to fetch itself. One that is given to the
        // request is lost as soon as the memory it is in is tidied.
        const res = await fetch(await signer.sign(new URL(file, at).href, { method, body, headers }), { signal: AbortSignal.timeout(patience) })
        if (res.ok || takes.includes(res.status)) return res
        await res.body?.cancel()
        kind = res.status
      } catch (err) {
        kind = err.name === 'TimeoutError' ? 'SLOW' : 'AWAY'
      }
      if (go === 3 || (kind >= 400 && kind < 500 && kind !== 429)) throw new Away(kind)
      await wait(pause * go)
    }
  }

  return {
    async put(file, bytes, type) {
      const res = await ask(file, { method: 'PUT', body: bytes, headers: { 'content-type': type }, patience: bytes.length > 5e6 ? long : short })
      await res.body?.cancel()
    },
    // The whole of a file, or null if it is not there.
    async get(file) {
      const res = await ask(file, { takes: [404] })
      if (res.status === 404) { await res.body?.cancel(); return null }
      return Buffer.from(await res.arrayBuffer())
    },
    // A film, or the part of it that was asked for, as it arrives:
    // { status, length, range, body }, or null. If there is no such part
    // that is all there is to say, and what the storage says is not passed
    // on.
    async open(file, range = null) {
      const res = await ask(file, { headers: range ? { range } : {}, patience: long, takes: [404, 416] })
      const { status } = res
      if (status === 404 || status === 416) await res.body?.cancel()
      if (status === 404) return null
      return { status, length: status === 416 ? null : res.headers.get('content-length'), range: res.headers.get('content-range'), body: status === 416 ? null : res.body }
    },
    // One that is not there already is as good as deleted.
    async remove(file) {
      const res = await ask(file, { method: 'DELETE', takes: [404] })
      await res.body?.cancel()
    },
  }
}
