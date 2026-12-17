import * as T from '../web/three.module.min.js'
import assert from 'node:assert/strict'
import { makeAnimal } from '../web/animals.js'
const { p, animate } = makeAnimal(12, { visitors: new T.Texture() })
const head = p.children[0],
  rod = p.userData.lure
const [stem, light, halo] = rod.children
const point = new T.Vector3(),
  root = new T.Vector3()
const ray = new T.Raycaster()
for (let frame = 0; frame < 240; frame++) {
  animate(frame / 24)
  p.rotation.set(0.93 * Math.sin(frame / 23), frame / 33, 0.3)
  p.updateMatrixWorld(true)
  rod.getWorldPosition(root)
  for (const vec of [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
    [-1, 0, 0],
    [0, -1, 0],
    [0, 0, -1],
  ]) {
    ray.set(root, new T.Vector3(...vec).applyQuaternion(p.quaternion))
    const hits = ray.intersectObject(head)
    assert(hits.length && hits[0].distance > 0.02, 'Lure root exposed')
  }
  stem.localToWorld(point.copy(stem.geometry.parameters.path.getPoint(1)))
  assert(light.getWorldPosition(new T.Vector3()).distanceTo(point) < 1e-6)
  assert(halo.getWorldPosition(new T.Vector3()).distanceTo(point) < 1e-6)
}
console.log('Lure socket and light stayed attached across 240 poses')
