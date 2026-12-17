export const duration = 120
export function diveAt(seconds) {
  const x = Math.max(0, Math.min(9, (seconds - 6) / 12))
  return x - (0.78 * Math.sin(Math.PI * 2 * x)) / (Math.PI * 2)
}
export function timeAt(position) {
  if (position <= 0) return 6
  let lo = 6,
    hi = 114
  for (let i = 0; i < 22; i++) {
    const mid = (lo + hi) / 2
    if (diveAt(mid) < position) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

function ramp(value, start, end) {
  const x = Math.max(0, Math.min(1, (value - start) / (end - start)))
  return x * x * (3 - 2 * x)
}
const holds = [
  [9.6, 14.4, 7],
  [21.6, 26.4, 6],
  [31.5, 35, 16],
  [35, 38.4, 6],
  [45.6, 50.4, 5],
  [57, 63, 14],
  [69.6, 74.4, 6],
]
export function elapsed(cue) {
  let seconds = cue
  for (const [a, b, n] of holds) seconds += n * ramp(cue, a, b)
  return seconds
}
export const eyeTime = elapsed(33.25),
  crownTime = elapsed(60)
export function cueAt(time) {
  let offset = 0
  for (const [a, b, n] of holds) {
    if (time <= a + offset) return time - offset
    if (time < b + offset + n) {
      let lo = a,
        hi = b
      for (let i = 0; i < 30; i++) {
        const mid = (lo + hi) * 0.5
        if (mid + offset + n * ramp(mid, a, b) < time) lo = mid
        else hi = mid
      }
      return (lo + hi) * 0.5
    }
    offset += n
  }
  return time - offset
}
