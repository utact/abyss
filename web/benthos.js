import * as T from './three.module.min.js'
import { loft, skin, patch } from './anatomy.js'
const { sin, cos, PI } = Math
const tau = 2 * PI
const soft = `
 float rim=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.6);
 outgoingLight=mix(sampleColor.rgb,outgoingLight,.42)*vec3(.8,.85,.95)+vec3(.07,.08,.094)*rim;
 `
const peristalsis = `
 vec3 bend(vec3 p){
 float wave=sin(2.3*p.x-oceanTime*1.52);
 float amplitude=.035+.089*smoothstep(.38,1.08,p.y);
 float height=smoothstep(.36,1.11,p.y);
 float tip=smoothstep(.45,.88,-p.y);
 float delay=p.z*4.+p.y*3.1;
 return vec3(p.x+.041*wave+height*.113*sin(oceanTime*1.32+delay)+tip*.06*wave,
 p.y*(1.-.034*wave)+.053*sin(2.*p.x-oceanTime*.87)+.041*tip*wave,
 p.z*(1.+.05*wave)+amplitude*sin(1.27*oceanTime+delay));
 }`
export function cucumber(p, map) {
  const clock = { value: 0 }
  const shell = skin(map, clock, peristalsis, soft, { roughness: 0.47 })
  const rows = [
    [108, 477, 515, 10],
    [123, 433, 548, 61],
    [169, 392, 565, 102],
    [230, 358, 598, 127],
    [351, 318, 642, 166],
    [557, 267, 661, 201],
    [748, 237, 654, 218],
    [973, 217, 641, 221],
    [1163, 241, 633, 205],
    [1397, 304, 631, 164],
    [1575, 360, 614, 129],
    [1692, 409, 589, 99],
    [1750, 484, 556, 47],
    [1759, 519, 521, 1],
  ]
  const vertex = (x, y, z, u = x, v = y) => [
    (x - 914) / 369,
    (455 - y) / 369,
    z / 369,
    u / 1774,
    v / 887,
  ]
  loft(
    p,
    shell,
    rows,
    ([x, hi, lo, r], c, s) => {
      const y = (hi + lo + s * (lo - hi)) * 0.5
      const b = 0.017 * cos(x * 0.023 + 3 * c) + 0.007 * sin(x * 0.18 + s * 1.23)
      return vertex(x, y + b * 120, c * r * (1 + b), x, y - 4 * s)
    },
    220,
    92,
  )
  for (let k of [-1, 1]) {
    for (const [j, x] of [322, 563, 794, 1011, 1222, 1362, 1531].entries()) {
      const y = j === 0 || j === 6 ? 615 : j === 1 ? 643 : 631
      const z = k * (71 + sin(j * 0.56) * 27)
      const drift = 39 * cos((PI * j) / 6)
      loft(
        p,
        shell,
        [
          [0, 21],
          [0.22, 26],
          [0.39, 15],
          [0.68, 11],
          [0.86, 16],
          [0.94, 13],
          [1, 0.1],
        ],
        ([u, r], c, s) => {
          return vertex(
            x - drift * u + r * c,
            y - 49 + u * 159,
            z + u * 22 * k + r * s,
            990 + 25 * c,
            558 + 48 * u,
          )
        },
        40,
        26,
      )
    }
  }
  for (let j = 0; j < 10; j++) {
    const q = (tau * j) / 10
    const h = 181 + 165 * (0.5 + 0.5 * sin(j * 7.82))
    const spread = 143 * cos(q)
    loft(
      p,
      shell,
      [
        [0, 32],
        [0.15, 29],
        [0.45, 19],
        [0.74, 12],
        [0.91, 8],
        [0.972, 10],
        [1, 0.15],
      ],
      ([u, r], c, s) => {
        const x = 188 + 73 * cos(q) + u * spread + u * 31 * sin(6 * u + q)
        const y = 418 - u * h + 33 * sin(q)
        const z = 59 * sin(q) + 97 * sin(q) * u
        return vertex(x + r * c, y, z + r * s, 208 + 18 * c, 437 - 79 * u)
      },
      58,
      28,
    )
  }
  return (t) => (clock.value = t)
}

const arthropod = `
 vec3 bend(vec3 p){
 float tail=smoothstep(.12,2.4,p.x);
 float feeler=smoothstep(1.66,2.61,-p.x);
 float leg=smoothstep(-.085,.73,-p.y)*(1.-tail)*(1.-feeler);
 float ripple=sin(oceanTime*3.85+p.x*5.+p.z*1.6);
 float pulse=sin(oceanTime*1.44);
 p.x+=.146*leg*ripple-.11*tail*tail*pulse;
 p.y+=leg*.049*ripple+tail*.181*pulse+.061*feeler*sin(oceanTime*2.1+p.y*4.);
 p.z+=feeler*.27*sin(oceanTime*1.8+4.*p.y)+leg*.074*cos(oceanTime*3.85+p.x*5.);
 return p;
 }`
const carapace = [
  [185, 352, 362, 3],
  [236, 293, 379, 49],
  [299, 222, 433, 97],
  [365, 174, 449, 115],
  [485, 97, 447, 151],
  [572, 66, 421, 181],
  [700, 38, 409, 202],
  [870, 47, 383, 198],
  [1019, 99, 402, 166],
  [1144, 154, 431, 141],
  [1233, 232, 482, 117],
  [1313, 319, 554, 83],
  [1372, 411, 634, 64],
  [1404, 480, 637, 37],
  [1431, 571, 609, 6],
]
export function amphipod(p, map) {
  const clock = { value: 0 }
  const shell = skin(map, clock, arthropod, soft, { roughness: 0.43 })
  const limbs = skin(map, clock, arthropod, soft, { roughness: 0.34 })
  function vertex(x, y, z, s = x, t = y) {
    return [(x - 812) / 305, (390 - y) / 305, z / 305, s / 1536, t / 1024]
  }
  loft(
    p,
    shell,
    carapace,
    ([x, hi, lo, r], c, s) => {
      const y = (hi + lo + s * (lo - hi)) * 0.5
      const v = s < 0 ? -s : 0
      const flute = 0.023 * cos((x - 26 * s) * 0.047)
      return vertex(x, y, r * c * (1 + flute), x, y + v * 3)
    },
    280,
    116,
  )
  for (let k of [-1, 1]) {
    for (let i = 2; i <= 11; i++) {
      const [x, h, l, w] = carapace[i],
        width = (x - carapace[i - 1][0]) * 0.52
      patch(p, shell, 50, 45, (u, v) => {
        const xx = x - 2 * width * u + 34 * sin(v * PI) + 51 * (0.5 - v)
        const yy = h + (l - h) * (0.31 + 0.74 * v) + 15 * sin(u * PI)
        const arc = Math.sin(PI * (0.32 + 0.63 * v))
        const zz = (0.31 + 0.76 * arc) * w + 14 * sin(u * PI) + v * 9
        return vertex(
          xx,
          yy,
          k * zz,
          x - 1.55 * width * u + 19 * sin(v * PI),
          h + (l - h) * (0.29 + 0.59 * v),
        )
      })
    }
    for (let i = 0; i < 8; i++) {
      const x = 371 + i * 103
      const y = 348 - 48 * sin(i * 0.52)
      const r = i < 2 ? 94 : 146
      const length = 232 + 141 * sin(i * 0.47)
      const dir = i < 4 ? -1 : 1
      const joints = [
        [0, 0, 12],
        [17, 0.16, 29],
        [28, 0.207, 18],
        [37, 0.35, 25],
        [57, 0.46, 17],
        [63, 0.49, 10],
        [99, 0.66, 13],
        [125, 0.79, 8],
        [131, 0.92, 6],
        [116, 1, 0.28],
      ]
      loft(
        p,
        limbs,
        joints,
        ([dx, u, w], c, s) => {
          const xx = x + dir * dx
          const zz = k * (r * (0.59 + u * 0.46) + 28 * sin(u * PI) + s * w)
          return vertex(xx + c * w, y + u * length, zz, 755 + 192 * u + 12 * c, 293 + 66 * u)
        },
        66,
        20,
      )
    }
    for (let j = 0; j < 2; j++) {
      loft(
        p,
        limbs,
        [
          [0, 14],
          [0.16, 11],
          [0.21, 5],
          [0.39, 4],
          [0.79, 2],
          [1, 0.45],
        ],
        ([u, r], c, s) => {
          const x = 214 - 189 * sin(u * 1.77) - j * 53 * u
          const y = 348 + (j ? 475 : 616) * u
          return vertex(x + c * r, y, k * (42 + 62 * u + 37 * j) + r * s, 322 + 13 * c, 316 + 30 * u)
        },
        96,
        14,
      )
    }
    for (let j = 0; j < 3; j++) {
      loft(
        p,
        limbs,
        [
          [0, 14],
          [0.21, 28],
          [0.51, 19],
          [0.91, 6],
          [1, 0.3],
        ],
        ([u, w], c, s) => {
          const x = 1350 + (27 + 62 * j) * u
          return vertex(
            x + w * c,
            543 + (285 - j * 38) * u,
            k * (24 + 88 * u + 25 * j) + w * s,
            1331 + 42 * u + c * 17,
            449 + 156 * u,
          )
        },
        48,
        24,
      )
    }
  }
  return (t) => (clock.value = t)
}
