import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
const binary = await readFile(new URL('../web/dive.wasm', import.meta.url))
const { instance } = await WebAssembly.instantiate(binary)
const { depth, zone, daylight, memory, current } = instance.exports
assert.equal(depth(-1), 0)
assert.equal(depth(12), 10935)
assert.equal(depth(2.5), 1115)
for (const [threshold, next] of [
  [200, 1],
  [1000, 2],
  [4000, 3],
  [6000, 4],
]) {
  assert.equal(zone(threshold - 0.01), next - 1)
  assert.equal(zone(threshold), next)
}
assert.equal(daylight(0), 1)
assert.equal(daylight(1500), 0)
for (let step = 1; step <= 900; step++) {
  const now = depth(step / 100),
    before = depth((step - 1) / 100)
  assert(now > before)
  assert(daylight(now) <= daylight(before))
}
function particles(t, pos) {
  const ptr = current(t, pos)
  const frame = new Float32Array(memory.buffer, ptr, 1200 * 4).slice()
  assert(frame.every((x) => x >= 0 && x <= 1))
  return frame
}
const start = particles(0, 0)
assert.notDeepEqual(particles(1, 0), start)
assert.notDeepEqual(particles(0, 2), start)
particles(36000, 9)
assert.deepEqual(particles(0, 0), start)
const { advance, seabed } = instance.exports
for (const [initial, goal] of [
  [0, 9],
  [9, 0],
  [5, 5.125],
]) {
  let p = initial
  for (let k = 0; k < 600; k++) {
    const next = advance(p, goal, 1 / 60)
    assert(Math.abs(next - goal) <= Math.abs(p - goal))
    assert(Math.abs(next - p) < 0.027)
    p = next
  }
  assert.equal(p, goal)
}
const terrain = (region) => new Float32Array(memory.buffer, seabed(region), 145 * 97 * 3).slice()
const plain = terrain(6),
  trench = terrain(9)
assert(plain.every(Number.isFinite) && trench.every(Number.isFinite))
assert.notDeepEqual(plain, trench)
const { flock } = instance.exports
function sample(t, dt) {
  return new Float32Array(memory.buffer, flock(t, dt), 288 * 8).slice()
}
let initial = sample(0, 0)
for (let i = 1; i <= 180; i++) {
  let updated = sample(i / 60, 1 / 60)
  assert(updated.every(Number.isFinite))
  for (let k = 0; k < updated.length; k += 8) {
    const dx = updated[k] - initial[k],
      dy = updated[k + 1] - initial[k + 1],
      dz = updated[k + 2] - initial[k + 2]
    assert(Math.hypot(dx, dy, dz) <= 2.061 / 60)
  }
  initial = updated
}
const { clearance } = instance.exports
assert.equal(clearance(9), 2.27)
for (let step = 1; step <= 900; step++) {
  assert(clearance(step / 100) < clearance((step - 1) / 100))
}
console.log('Depth, navigation, daylight, particles, shoals and seabed passed.')
