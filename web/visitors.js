import { squid } from './squid.js'
import * as T from './three.module.min.js'
import { skin, loft, patch, socket, cylindrical } from './anatomy.js'
import { amphipod } from './benthos.js'
const { cos, sin, PI } = Math
const falloff = `
 outgoingLight=mix(outgoingLight,sampleColor.rgb,.49)*vec3(.48,.62,.74);
 float grazing=1.-abs(dot(normalize(vViewPosition),normal));
 outgoingLight+=vec3(.002,.019,.027)*grazing*grazing;
 `
const finBeat = `
 vec3 bend(vec3 p){
 float w=abs(p.z);
 float peak=oceanTime*1.44-.97*w+p.x*.72;
 float turn=.52*sin(peak)*smoothstep(.25,2.45,w);
 p.y+=w*sin(turn);
 p.z*=cos(turn);
 p.y+=.044*sin(1.44*oceanTime-1.86*p.x);
 return p;
 }`

export function manta(p, atlas) {
  const clock = { value: 0 }
  const mat = skin(
    atlas.visitors,
    clock,
    finBeat,
    falloff +
      `
 float sun=.56+.44*cos(5.1*localPos.z+sin(4.26*localPos.x+oceanTime*.84)+oceanTime);
 outgoingLight*=vec3(1.46,1.59,1.55);
 outgoingLight+=vec3(.018,.075,.095)*pow(sun,6.)+.024*abs(normal.z);
 float belly=1.-smoothstep(-.097,.018,localPos.y);
 outgoingLight=mix(outgoingLight,vec3(.41,.53,.56)*(.58+.34*normal.y),belly*.69);

 `,
  )
  const wing = [
    [0, 115, 431, 41],
    [38, 116, 424, 39],
    [65, 111, 405, 33],
    [84, 126, 394, 26],
    [132, 171, 362, 17],
    [206, 224, 332, 11],
    [282, 302, 330, 6],
    [306, 349, 353, 0.5],
  ]
  const rows = [
    ...wing
      .slice(1)
      .reverse()
      .map(([z, ...r]) => [-z, ...r]),
    ...wing,
  ]
  loft(
    p,
    mat,
    rows,
    ([z, l, r, h], c, s) => {
      const x = (r + l + (r - l) * c) / 2
      const u = (x - 256) / 140
      const roll = 0.031 * sin(u * 3.5) * Math.min(1, Math.abs(z / 180))
      return [u, (h * s) / 145 + roll, z / 140, (x - c * 5) / 1280, (322 + z * 0.93) / 1280]
    },
    212,
    94,
  )
  for (let k of [-1, 1]) {
    loft(
      p,
      mat,
      [
        [39, 49, 0.7],
        [58, 49, 7],
        [92, 56, 12],
        [116, 63, 16],
        [144, 64, 18],
        [192, 58, 5],
      ],
      ([x, z, r], c, s) => {
        return [
          (x - 256) / 140,
          (r * s - 0.044 * (x - 90)) / 137,
          ((z + r * c) * k) / 140,
          (186 + x * 0.41) / 1280,
          (322 + (z + 0.62 * r * c) * k) / 1280,
        ]
      },
      42,
      18,
    )
  }
  loft(
    p,
    mat,
    [
      [382, 6],
      [437, 3],
      [522, 1.5],
      [596, 0.16],
    ],
    ([x, r], c, s) => [(x - 256) / 140, (c * r) / 140, (r * s) / 140, 345 / 1280, 301 / 1280],
    46,
    12,
  )
  return (t) => (clock.value = t)
}
const scull = `
 vec3 bend(vec3 p){
 float phase=3.2*oceanTime-p.x*3.;
 float w=smoothstep(.18,1.68,p.x);
 p.z+=.32*w*sin(phase);
 p.y+=.043*w*cos(phase);
 return p;
 }`
export function angler(p, atlas, glow) {
  const clock = { value: 0 }
  const mat = skin(atlas.visitors, clock, scull, falloff, { roughness: 0.5 })
  function vertex(x, y, z) {
    return [(x - 906) / 218, (345 - y) / 218, z / 218, x / 1280, y / 1280]
  }
  const segments = [
    [754, 248, 256, 1],
    [784, 244, 291, 33],
    [804, 235, 374, 79],
    [822, 231, 459, 99],
    [848, 225, 488, 116],
    [908, 210, 482, 129],
    [971, 236, 439, 107],
    [1036, 278, 362, 64],
    [1101, 290, 334, 23],
  ]
  const shell = cylindrical(
    skin(
      atlas.visitors,
      clock,
      scull,
      falloff +
        `
 vec2 roughUV=vec2(.711,.733)+hull.xz*.066;
 vec3 scales=texture2D(map,roughUV).rgb;
 float top=smoothstep(.42,.77,abs(hull.y));
 float rim=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.);
 vec3 covering=scales*vec3(.5,.6,.66)+vec3(.004,.009,.013)+rim*vec3(.004,.031,.043);
 outgoingLight=mix(outgoingLight,covering,top);
 `,
    ),
  )
  const body = (rows) =>
    loft(p, shell, rows, ([x, h, b, r], c, s) => vertex(x, (b + h + (b - h) * s) / 2, r * c), 84, 42)
  body(segments)
  const jaw = [
    [663, 404, 412, 0.7],
    [689, 398, 436, 38],
    [756, 398, 472, 67],
    [820, 388, 487, 90],
    [864, 396, 481, 95],
  ]
  body(jaw)
  const tooth = skin(
    atlas.visitors,
    clock,
    scull,
    'outgoingLight=vec3(.24,.36,.38)*(.38+.62*abs(normal.z));',
    { roughness: 0.24 },
  )
  for (let side of [-1, 1]) {
    for (let j = 0; j < 10; j++) {
      const f = j / 10
      for (let k of [-1, 1]) {
        const top = k > 0
        const [x, y, z] = vertex(
          ...socket(top ? segments : jaw, top ? 769 + 40 * f : 685 + 111 * f, side, k),
        )
        const len = (0.336 - 0.22 * f) * (0.56 + 0.44 * sin(j * 4.9) ** 2)
        loft(
          p,
          tooth,
          [[0], [1]],
          (_, c, s, u) => {
            const radius = 0.01 * (1 - u)
            return [
              x + radius * c - 0.108 * k * u + 0.041 * u * u,
              y - k * u * (len + 0.053),
              z + radius * s,
              0,
              0,
            ]
          },
          12,
          8,
        )
      }
    }
  }
  patch(p, mat, 42, 48, (u, v) => {
    const x = 1086 + u * 129,
      y = 311 + (v - 0.5) * (44 + 89 * u)
    return vertex(x, y, 0.09 * 31 * cos(v * 54))
  })
  patch(p, mat, 28, 14, (u, v) =>
    vertex(946 + 112 * u, 229 + 42 * u - v * 57 * sin(PI * u), 2 * sin(u * 47)),
  )
  const rod = new T.Group()
  p.add(rod)
  const root = new T.Vector3(...vertex(828, 257, 0))
  rod.position.copy(root)
  const curve = new T.CatmullRomCurve3(
    [
      root.clone(),
      new T.Vector3(-0.411, 0.564, 0),
      new T.Vector3(-0.7, 0.819, 0),
      new T.Vector3(-0.973, 0.804, 0),
      new T.Vector3(-1.126, 0.66, 0),
    ].map((v) => v.sub(root)),
  )
  rod.add(
    new T.Mesh(
      new T.TubeGeometry(curve, 68, 0.013, 14),
      new T.MeshStandardMaterial({ color: 0x938e79 }),
    ),
  )
  const tip = new T.Mesh(
    new T.SphereGeometry(0.032, 24, 14),
    new T.MeshBasicMaterial({ color: 0xaffffa }),
  )
  tip.position.copy(curve.points.at(-1))
  rod.add(tip)
  const lure = glow(rod, 0x8afbee, ...tip.position.toArray(), 0.48)
  p.userData.lure = rod
  return (t) => {
    clock.value = t
    lure.material.uniforms.power.value = 0.71 + 0.22 * sin(t * 2.4)
    rod.rotation.z = 0.039 * sin(2 * t)
  }
}
const habitats = [
  [manta, 0.6, 0.96, 3.72, -11.8, 0.74, 0.164, 1],
  [squid, 1.59, -0.64, -1.62, -6.9, 0.48, 0.195, -1],
  [amphipod, 5.71, 0.64, -1.4, -4.4, 0.18, 0.24, 1],
  [amphipod, 8.57, 0.56, -1.31, -4.2, 0.16, 0.18, 1],
  [amphipod, 9.02, -0.54, -1.54, -2.9, 0.19, 0.11, -1],
]
export function visitors(scene, textures) {
  const visitors = habitats.map(([create, at, x, y, z, size, speed, direction], i) => {
    const p = new T.Group(),
      parts = new Set()
    const update = create === amphipod ? create(p, textures.amphipod) : create(p, textures)
    p.traverse((m) => {
      if (m.material) {
        m.material.transparent = true
        parts.add(m.material)
      }
    })
    p.visible = false
    scene.add(p)
    return { p, at, x, y, z, size, speed, direction, parts, update, i, create }
  })
  return (t, pos, aspect, focus) => {
    for (const a of visitors) {
      const f = pos - a.at
      const fade =
        (1 - T.MathUtils.smoothstep(Math.abs(f), 0.045, 0.385)) *
        (1 - 0.97 * focus) *
        (a.create === manta ? 0.46 : 0.39)
      const p = a.p
      p.visible = fade > 0.008
      if (!p.visible) continue
      const q = t * a.speed + a.i * 0.49
      const ss = a.size * Math.min(1, aspect * 1.28)
      p.scale.set(a.direction * ss, ss, ss)
      const tidal = a.create === manta ? 1.35 : 1.25
      const x = a.x * 3.54 * aspect + tidal * cos(q) - f * a.direction * 1.15
      const z = a.z + 0.85 * sin(q) - f * f * 4.2
      p.position.set(x, a.y + f * 4.06 + 0.189 * sin(q * 2.5), z)
      p.rotation.set(
        a.create === manta ? 0.69 + 0.11 * sin(q) : 0.12 * cos(q),
        0.36 * sin(q) + a.direction * 0.15,
        a.create === squid ? -0.18 * a.direction + 0.09 * sin(q) : 0.126 * sin(q * 0.7),
      )
      for (const mat of a.parts) mat.opacity = fade
      a.update(t + a.i * 1.62)
    }
  }
}
