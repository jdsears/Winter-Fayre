// What a gift comes to. The server draws the pages with it, and the
// calculators on them (client/give.js) work with the same sums, so the
// two cannot disagree. Money is whole pence everywhere, and is turned
// into words only here.

export const pounds = (pence) => {
  const whole = pence % 100 === 0
  return `£${(pence / 100).toLocaleString('en-GB', { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 })}`
}

// What a gift is worth to sport. Gift Aid adds 25p to every £1 from a UK
// taxpayer. An employer who matches a gift pound for pound gives as much
// again, and that is the company's own gift, with no Gift Aid on it.
export function worth(gift, { giftAid = false, matched = false } = {}) {
  const aid = giftAid ? Math.round(gift / 4) : 0
  const match = matched ? gift : 0
  return { gift, aid, match, total: gift + aid + match }
}

// The amounts there are to choose from for every month, and the one that
// is chosen to begin with.
export const MONTHLY = [500, 1000, 2500, 5000]
export const MONTHLY_FIRST = 1000

// The sums offered by the calculator for any gift, and the one it starts
// with.
export const GIFTS = [1000, 10000, 100000]
export const GIFT_FIRST = 10000

// The most letters a sum may have, so that however large it is, what it
// comes to has room.
export const SUM_LETTERS = 9

// A sum as someone types it, in pence: "£1,000", "12.50", "7." half way
// through. What is not a sum of money is nothing, and so is less than
// nothing.
export function readSum(text) {
  const typed = String(text ?? '').slice(0, 20).replace(/[£,\s]/g, '')
  const m = /^(\d{0,9})(?:\.(\d{0,2})\d*)?$/.exec(typed)
  return m ? Number(m[1] || 0) * 100 + Number((m[2] || '').padEnd(2, '0')) : 0
}
