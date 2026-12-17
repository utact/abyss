import * as T from './three.module.min.js'
import { loft, patch, profile, skin, socket } from './anatomy.js'
const { sin, cos, PI, sqrt } = Math
const dragon = [
  [32, 229, 235, 2],
  [48, 217, 238, 28],
  [103, 194, 253, 66],
  [145, 185, 272, 85],
  [195, 179, 301, 94],
  [247, 175, 348, 98],
  [312, 175, 341, 98],
  [396, 174, 334, 88],
  [550, 181, 334, 76],
  [780, 195, 330, 65],
  [984, 204, 321, 55],
  [1123, 212, 306, 44],
  [1260, 225, 291, 32],
  [1373, 231, 278, 18],
  [1415, 245, 262, 8],
]
const snail = [
  [15, 735, 764, 5],
  [25, 716, 797, 51],
  [45, 688, 826, 97],
  [88, 646, 852, 141],
  [157, 605, 866, 184],
  [249, 564, 871, 201],
  [340, 531, 870, 197],
  [444, 548, 857, 188],
  [573, 577, 834, 159],
  [708, 621, 807, 108],
  [809, 645, 758, 74],
  [992, 673, 739, 47],
  [1168, 699, 729, 26],
  [1345, 716, 726, 11],
  [1499, 719, 721, 0.65],
]
function column(x, origin) {
  return (x - 739) / (origin === 260 ? 273 : 287)
}
function swimMotion(black) {
  return `
 vec3 bend(vec3 p){
 float q=clamp((p.x+2.67)/5.5,0.,1.);
 float phase=oceanTime*${black ? '2.18' : '1.64'}-q*6.21;
 float amplitude=${black ? '.98' : '.83'};
 float k=q*q*amplitude;
 float slope=(2.*q*amplitude*sin(phase)-k*6.21*cos(phase))/5.5;
 float c=inversesqrt(1.+slope*slope);
 vec3 offset=p;
 offset.z=p.z*c+k*sin(phase);
 offset.x-=c*p.z*slope+.29*q*q*q*(.77+.23*cos(phase)*cos(phase));
 offset.y+=.042*sin(phase*.67);
 return offset;
 }`
}
const dermis = `
 float edge=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);
 vec3 animal=mix(sampleColor.rgb,outgoingLight,.38);
 outgoingLight=animal*vec3(.71,.86,.97)+vec3(.012,.068,.092)*edge;
 `
const scales = `
 float yr=(1.-vMapUv.y)*1024.;
 float xr=vMapUv.x*1536.;
 float cold=smoothstep(1.18,1.82,sampleColor.b/(sampleColor.r+.004));
 float wave=.68+.32*sin(oceanTime*2.3-xr*.012);
 float a=yr-259.+.000034*pow(abs(xr-770.),2.);
 float b=yr-315.+.000084*pow(abs(xr-510.),2.);
 float bars=smoothstep(346.,423.,xr)*(1.-smoothstep(1325.,1394.,xr));
 float light=bars*(exp(-abs(a)*.087)+exp(-abs(b)*.094));
 outgoingLight+=vec3(.005,.17,.27)*wave*(light*.38+cold*smoothstep(.056,.44,sampleColor.b));
 `

export function fishes(p, map, black, glow) {
  const origin = black ? 260 : 712
  const clock = { value: 0 },
    rig = swimMotion(black)
  const body = skin(map, clock, rig, dermis + (black ? scales : ''), { roughness: 0.42 })
  const fin = skin(map, clock, rig, dermis, {
    roughness: 0.65,
    transparent: true,
    opacity: black ? 0.43 : 0.54,
    depthWrite: false,
  })
  const vertex = (x, y, z, u = x, v = y) => [
    column(x, origin),
    (origin - y) / 281,
    z / 281,
    u / 1536,
    v / 1024,
  ]
  const shape = (rows, mat = body) =>
    loft(
      p,
      mat,
      rows,
      ([x, top, bottom, r], c, s) => {
        const y = (top + bottom + (bottom - top) * s) / 2
        return vertex(x, y, r * c, x, y - 0.016 * (bottom - top) * s)
      },
      192,
      88,
    )
  shape(black ? dragon : snail)
  if (black) {
    const jaw = [
      [25, 344, 350, 3],
      [52, 340, 359, 26],
      [104, 331, 360, 47],
      [156, 319, 357, 65],
      [192, 311, 353, 76],
      [236, 320, 348, 67],
      [282, 316, 343, 53],
    ]
    shape(jaw)
    const toothMat = skin(map, clock, rig, 'outgoingLight=vec3(.36,.59,.65)*(.46+.54*abs(normal.z));', {
      roughness: 0.26,
    })
    for (let side of [-1, 1])
      for (let i = 0; i < 9; i++) {
        const u = i / 9
        for (let sign of [-1, 1]) {
          const h = (0.136 - 0.069 * u) * (0.86 + 0.22 * sin(i * 8.7))
          const [x, y, z] = vertex(...socket(sign === 1 ? dragon : jaw, 47 + 148 * u, side, sign))
          loft(
            p,
            toothMat,
            [[0], [1]],
            (_, c, s, f) => {
              const r = 0.012 * (1 - f)
              return [x + f * f * 0.034 + c * r, y - sign * f * (h + 0.029), z + r * s, 0, 0]
            },
            18,
            12,
          )
        }
      }
    const path = new T.CatmullRomCurve3([
      new T.Vector3(-2.517, -0.322, 0),
      new T.Vector3(-2.54, -0.6, 0.03),
      new T.Vector3(-2.43, -0.97, 0.11),
      new T.Vector3(-2.24, -1.15, 0.13),
    ])
    const stalk = new T.Mesh(
      new T.TubeGeometry(path, 46, 0.009, 12),
      new T.MeshStandardMaterial({ color: 0x637c88 }),
    )
    p.add(stalk)
    const bulb = glow(p, 0x64fff8, -2.24, -1.15, 0.13, 0.96)
    const core = new T.Mesh(
      new T.SphereGeometry(0.036, 24, 18),
      new T.MeshBasicMaterial({ color: 0xeaffff }),
    )
    core.position.copy(bulb.position)
    p.add(core)
    const anchor = new T.Group()
    p.add(anchor)
    anchor.position.copy(path.points[0])
    for (const m of [core, bulb, stalk]) {
      anchor.add(m)
      m.position.sub(anchor.position)
    }
    p.userData.bait = anchor
    patch(p, fin, 46, 64, (u, v) => {
      const q = v * 2 - 1
      let x = 1372 + u * (143 + 14 * Math.abs(q))
      const y = 251 + q * (21 + u * 84) + 4 * sin(q * 5) * u
      return vertex(x, y, 6 * u * sin(q * 42), Math.min(1512, x), y)
    })
  } else {
    const fan = skin(
      map,
      clock,
      `
 ${rig.replace('vec3 bend', 'vec3 swim')}
 vec3 bend(vec3 p){
 float f=clamp((p.x+1.68)*.86,0.,1.);
 float k=sign(p.z);
 float phase=oceanTime*2.6+p.y*1.6;
 p.z+=k*f*(.21+.27*sin(phase));
 p.x-=.16*f*sin(phase)*sin(phase);
 p.y+=.084*f*cos(phase);
 return swim(p);
 }`,
      dermis,
      { transparent: true, opacity: 0.8, depthWrite: false },
    )
    for (let side of [-1, 1]) {
      const edge = profile([
        [279, 772, 793, 189],
        [355, 697, 887, 212],
        [450, 655, 934, 238],
        [515, 644, 915, 255],
        [579, 680, 865, 264],
        [597, 741, 824, 260],
        [602, 755, 786, 257],
      ])
      patch(p, fan, 88, 72, (u, v) => {
        const [x, top, base, z] = edge(u)
        const y = top + (base - top) * v
        return vertex(x, y, side * (z + sin(v * 36) * u * 2.6))
      })
    }
  }
  for (let side of [-1, 1]) {
    const ridge = black
      ? side === -1
        ? [
            [1143, 216, 216],
            [1210, 217, 192],
            [1284, 227, 173],
            [1317, 228, 170],
          ]
        : [
            [1135, 299, 301],
            [1204, 294, 330],
            [1268, 291, 348],
            [1302, 286, 354],
          ]
      : side === -1
        ? [
            [445, 550, 548],
            [550, 586, 510],
            [650, 615, 529],
            [748, 637, 572],
            [834, 649, 570],
            [986, 676, 611],
            [1150, 699, 644],
            [1318, 715, 691],
            [1454, 721, 717],
            [1511, 713, 709],
          ]
        : [
            [589, 819, 825],
            [703, 791, 858],
            [802, 750, 853],
            [916, 737, 851],
            [1090, 727, 799],
            [1290, 722, 753],
            [1450, 721, 733],
            [1508, 713, 716],
          ]
    const shape = profile(ridge)
    patch(p, fin, 176, 20, (u, v) => {
      const [x, root, tip] = shape(u)
      const y = root + (tip - root) * v
      return vertex(x, y, 4 * sin(98 * u) * v)
    })
  }
  return (t) => {
    clock.value = t
    if (black) {
      const bait = p.userData.bait,
        q = (2.67 - 2.517) / 5.5,
        phase = t * 2.18 - q * 6.21
      bait.position.y = -0.322 + 0.042 * sin(phase * 0.67)
      bait.position.z = q * q * 0.98 * sin(phase)
      bait.rotation.z = 0.17 * sin(t * 1.4)
    }
  }
}
