import assert from 'node:assert/strict'
import { spline, paths, dolly } from '../web/shots.js'
import { diveAt, timeAt } from '../web/voyage.js'

for (let i = 0; i < 900; i++) {
  const position = i / 100
  assert(Math.abs(position - diveAt(timeAt(position))) < 0.00001)
}
for (const keys of [dolly, ...paths]) {
  for (let j = 1; j < keys.length - 1; j++) {
    const t = keys[j][0],
      epsilon = 0.0001
    const a = spline(keys, t - epsilon),
      b = spline(keys, t),
      c = spline(keys, t + epsilon)
    for (let k = 0; k < b.length; k++) {
      assert(Math.abs(b[k] - keys[j][k + 1]) < 1e-7)
      assert(Math.abs((c[k] - 2 * b[k] + a[k]) / epsilon) < 0.002, 'camera velocity discontinuity')
    }
  }
}
const [x] = spline(paths[0], 7)
assert(x < -1.8)
assert(spline(dolly, 9)[2] < spline(dolly, 6)[2])
assert(Math.abs(spline(dolly, 12.1)[6] - spline(paths[10], 0.1)[2]) < 0.5)
assert(spline(paths[1], 6)[1] > 5)

const { cueAt, elapsed, duration } = await import('../web/voyage.js')
const { stops } = await import('../web/species.js')
assert.equal(elapsed(duration), 180)
for (let i = 0; i <= 1800; i++) {
  const time = i / 10
  assert(Math.abs(elapsed(cueAt(time)) - time) < 1e-6)
  if (i) assert(cueAt(time) > cueAt(time - 0.1))
}
for (const stop of stops) assert(Math.abs(stop - diveAt(cueAt(elapsed(timeAt(stop))))) < 1e-5)
console.log(
  'Reversible navigation, camera continuity, shark pass, focal handoff and jelly ascent passed.',
)
