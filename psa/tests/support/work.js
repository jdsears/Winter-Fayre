// How long some work keeps this program busy, in thousandths of a second,
// however much else the machine is doing at the time. It is for finding
// work that grows far faster than what it is given: ten times the length
// must not take a hundred times as long. So a test that asks this gives
// it something very long, and a limit many times what it should need.

export function busyFor(work) {
  const from = process.cpuUsage()
  work()
  const { user, system } = process.cpuUsage(from)
  return Math.round((user + system) / 1000)
}
