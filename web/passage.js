import { stops } from './species.js'
import { timeAt, eyeTime, crownTime, elapsed } from './voyage.js'
import { paths, dolly, spline, broadside } from './shots.js'
import * as T from './three.module.min.js'
import { makeAnimal } from './animals.js'

const { sin, cos, abs } = Math
const blend = T.MathUtils.lerp
const smooth = T.MathUtils.smoothstep
const sizes = [
  1, 0.82, 0.81, 0.89, 0.67, 0.785, 0.81, 0.82, 0.78, 0.835, 1.05, 1.23, 1.14, 1.03, 0.89, 0.81, 1.1,
]
const speed = [
  1.45, 1.08, 1.32, 1.47, 0.91, 1.28, 1.17, 1.05, 1.79, 1.12, 0.9, 1.24, 0.86, 1.36, 0.82, 1, 0.82,
]
function build(scene, id, textures) {
  const animal = makeAnimal(id, textures)
  const mats = new Set()
  animal.p.traverse((m) => {
    if (!m.material) return
    const mat = m.material
    if (mats.has(mat)) return
    mats.add(mat)
    const original = mat.onBeforeCompile
    const key = mat.customProgramCacheKey()
    mat.onBeforeCompile = function (shader, renderer) {
      original.call(this, shader, renderer)
      shader.uniforms.presence = animal.presence
      shader.fragmentShader =
        'uniform float presence;\n' +
        shader.fragmentShader.replace(
          '#include <dithering_fragment>',
          `
 gl_FragColor.a*=presence;
 #include <dithering_fragment>`,
        )
    }
    mat.customProgramCacheKey = () => key + '-depth'
    mat.transparent = true
  })
  animal.presence = { value: 1 }
  scene.add(animal.p)
  return animal
}
export function passage(scene, cam, textures) {
  const cache = []
  const picker = new T.Raycaster()
  const point = new T.Vector2()
  function hit(x, y, index) {
    const specimen = cache[index]
    if (!specimen || !specimen.p.visible) return false
    point.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2)
    picker.setFromCamera(point, cam)
    picker.params.Line.threshold = 0.035
    return picker.intersectObject(specimen.p, true).some((item) => !item.object.isSprite)
  }
  const haze = new T.Fog(0x011122, 7.95, 23.4)
  scene.fog = haze
  let gazeX = 0,
    gazeY = 0,
    focus = 0,
    mag = 1
  function update(t, dt, pos, index, observing, zoom, yaw, pitch, mx, my, seconds = timeAt(pos)) {
    const ease = 1 - Math.exp(-dt * 5.8)
    gazeX = blend(gazeX, mx, ease)
    gazeY = blend(gazeY, my, ease)
    focus = blend(focus, observing ? 1 : 0, ease)
    mag = blend(mag, zoom, ease)
    const wide = cam.aspect > 1,
      side = innerWidth >= 800 || (innerHeight <= 480 && wide)
    const base = Math.min(1.36, cam.aspect * (wide ? 0.81 : 0.97))
    const near =
      Math.min(
        1.45,
        Math.max(
          0.38,
          side ? ((innerWidth - Math.min(380, innerWidth * 0.46)) / innerHeight) * 0.86 : cam.aspect,
        ),
      ) * mag
    const day = 1 - smooth(pos, 0, 1.9)
    haze.color.setRGB(0.001 + 0.001 * day, 0.006 + 0.102 * day, 0.016 + 0.285 * day)
    const [cx, cy, cz, ax, ay, roll, focal] = spline(dolly, seconds)
    const free = 1 - focus,
      span = Math.min(1, cam.aspect / 1.55)
    const sway = 0.21 * sin(t * 0.34) + gazeX * 0.5
    const lift = 0.14 * cos(t * 0.41) - gazeY * 0.48
    cam.position.set(
      (cx * span + sway) * free,
      (cy + lift) * free,
      10 + (cz - 10 + 0.31 * sin(t * 0.26)) * free,
    )
    cam.lookAt((ax * span + sway * 0.46) * free, (ay + lift * 0.5) * free, 0)
    cam.rotateZ((roll + 0.013 * sin(t * 0.29)) * free)
    cam.updateMatrixWorld()
    cam.userData.focalDepth = cam.position.z - free * focal
    const cut = elapsed(seconds)
    const isolate = Math.max(
      1 - smooth(abs(cut - eyeTime), 6.6, 9.45),
      1 - smooth(abs(cut - crownTime), 6.1, 8.9),
    )
    for (let j = 0; j < paths.length; j++) {
      const local = j === 15 ? cut - eyeTime : j === 16 ? cut - crownTime : seconds - 6 - stops[j] * 12
      if (abs(local) >= (j >= 15 ? 10 : j >= 10 ? 4 : 9)) {
        if (cache[j]) cache[j].p.visible = false
        continue
      }
      const { p, animate, presence } = (cache[j] ??= build(scene, j, textures))
      const active = j === index ? focus : 0
      const dir = [2, 3, 6, 9, 11, 12].includes(j) ? -1 : 1
      const phase = t * 0.244 * speed[j] + j * 2.92
      const [lateral, height, depth, heading, tilt] = spline(paths[j], local)
      const x = cam.aspect * 3.54 * (lateral + 0.058 * sin(phase * 0.62 + j))
      const y = height + 0.166 * cos(phase)
      const z = depth + 0.23 * sin(phase * 0.86) + 0.12 * cos(t * 0.17 + j)
      const gap =
        j === 4
          ? 1 - smooth(local, 3.61, 5.67)
          : j === 3
            ? smooth(local, -4.46, -2.25)
            : j === 2
              ? 1 - smooth(local, 1.6, 2.57)
              : j === 5
                ? smooth(local, -5.24, -3.38) * (1 - smooth(local, 3.6, 5.7))
                : j === 6
                  ? smooth(local, -5.5, -3.4)
                  : 1
      const opacity =
        j === 10
          ? (1 - smooth(abs(local), 1.51, 3.67)) * (j === index ? 1 : free)
          : j >= 15
            ? (1 - smooth(abs(local), 7.66, 9.7)) * (j === index ? 1 : free)
            : (1 - isolate) *
              gap *
              (j >= 10
                ? j === 13
                  ? 1 - smooth(abs(local), 2.48, 3.92)
                  : 0.93 * (1 - smooth(abs(local), 0.73, 3.7))
                : 1 - smooth(abs(local), 7.2, 9)) *
              (1 - smooth(-z, 5, 13)) *
              (j === index ? 1 : free)
      presence.value = blend(opacity, 1, active)
      p.visible = presence.value > 0.002
      if (!p.visible) continue
      p.scale.setScalar(
        blend(
          base * sizes[j],
          near *
            [1, 0.9, 0.88, 0.92, 0.74, 0.91, 1, 0.89, 0.94, 0.9, 1.12, 1.44, 1.48, 1, 0.88, 0.71, 1.18][
              j
            ],
          active,
        ),
      )
      p.scale.x *= dir
      p.position.set(
        blend(x, side ? (-Math.min(380, innerWidth * 0.42) * 3.54) / innerHeight : 0, active),
        blend(y, side ? 0 : 1.41, active),
        blend(z, 0, active),
      )
      p.rotation.set(
        tilt + 0.11 * sin(phase) + gazeY * 0.18,
        heading + 0.12 * sin(phase * 0.61) + gazeX * 0.29,
        dir * (-0.052 + 0.084 * cos(phase * 0.83) - 0.028 * local),
      )
      if (j === 15) {
        const [aimX, aimY, dist, turn, roll] = spline(broadside, local)
        const scale = 3.77
        const orientation = cam.quaternion
          .clone()
          .multiply(new T.Quaternion().setFromEuler(new T.Euler(0.055 * sin(0.62 * local), turn, roll)))
        const anchor = new T.Vector3(-0.32, 0.024, 0.286)
          .multiplyScalar(scale)
          .applyQuaternion(orientation)
        const world = new T.Vector3(aimX, aimY, -dist)
          .applyQuaternion(cam.quaternion)
          .add(cam.position)
          .sub(anchor)
        p.position.lerp(world, free)
        p.quaternion.slerp(orientation, free)
        p.scale.lerp(new T.Vector3(scale, scale, scale), free)
        cam.userData.focalDepth = blend(cam.userData.focalDepth, Math.max(0.23, dist - 0.34), free)
      }
      if (j === 4) {
        const approach = smooth(local, -3.6, 3.78) * free
        p.scale.multiplyScalar(1 + 1.85 * approach)
        p.position.y -= 1.48 * approach
        p.position.z += 1.78 * approach
      }
      animate(t + j * 2.93, local, active)
      p.rotation.y = blend(p.rotation.y, yaw + 0.35, active)
      p.rotation.x = blend(p.rotation.x, pitch + (j === 10 ? 0.94 : 0.14), active)
    }
    return {
      subject: cache[index].p.position,
      focus,
      veil: Math.max(focus, isolate),
      gazeX: gazeX + free * ax * 0.59,
      gazeY: gazeY - free * ay * 0.61,
    }
  }
  return { hit, update }
}
