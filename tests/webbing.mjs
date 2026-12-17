import assert from 'node:assert/strict'
import * as T from '../web/three.module.min.js'
import { mantles } from '../web/mantles.js'

for (const vampire of [true, false]) {
  const group = new T.Group()
  const animate = mantles(group, new T.Texture(), vampire, () => ({
    position: new T.Vector3(),
    material: { uniforms: { power: { value: 1 } } },
  }))
  const geo = group.children[0].geometry
  const pos = geo.getAttribute('position')
  const normals = geo.getAttribute('normal')
  assert(pos.array.every(Number.isFinite) && normals.array.every(Number.isFinite))
  const edges = new Map()
  const ids = geo.index.array
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3()
  for (let i = 0; i < ids.length; i += 3) {
    const x = ids[i],
      y = ids[i + 1],
      z = ids[i + 2]
    a.fromBufferAttribute(pos, x)
    b.fromBufferAttribute(pos, y)
    c.fromBufferAttribute(pos, z)
    assert(b.sub(a).cross(c.sub(a)).lengthSq() > 1e-24, 'Collapsed triangle')
    for (const [u, v] of [
      [x, y],
      [y, z],
      [z, x],
    ]) {
      const key = Math.min(u, v) * pos.count + Math.max(u, v)
      const pair = edges.get(key) ?? [0, 0]
      pair[u < v ? 0 : 1]++
      edges.set(key, pair)
    }
  }
  for (const [forward, reverse] of edges.values())
    assert(forward === 1 && reverse === 1, 'Open or inconsistently oriented edge')
  assert.equal(pos.count - edges.size + ids.length / 3, 2)
  for (let t = 0; t < 10; t += 0.25) animate(t)
  console.log(
    vampire ? 'Vampire squid' : 'Dumbo octopus',
    pos.count,
    'vertices',
    edges.size,
    'closed edges',
  )
}
