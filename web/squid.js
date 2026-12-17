import * as T from './three.module.min.js'
import { loft, skin } from './anatomy.js'
const { sin, cos, PI } = Math
const tau = 2 * PI
const V = T.Vector3

const flesh = `
 float facing=abs(dot(normal,normalize(vViewPosition)));
 float edge=pow(1.-facing,2.4);
 float dorsal=smoothstep(-.27,.27,localPos.y);
 float freckles=1.-smoothstep(.055,.51,sampleColor.g);
 vec3 tone=mix(vec3(.57,.28,.24),vec3(.226,.034,.042),.36+.5*dorsal);
 float scatter=.29+.37*max(normal.y,0.)+.41*facing;
 outgoingLight=tone*scatter*mix(.48,1.,sampleColor.r)*(.95-.59*freckles)
 +outgoingLight*vec3(.17,.115,.135)+edge*vec3(.036,.094,.127);
 outgoingLight+=vec3(.23,.153,.13)*pow(max(0.,dot(normal,normalize(vec3(-.36,.56,.75)))),32.);
 `
const jet = `
 vec3 bend(vec3 p){
 float mantle=smoothstep(-.21,.18,p.x)*(1.-smoothstep(.86,1.56,p.x));
 float phase=oceanTime*2.11-2.73*p.x;
 float breath=.033*sin(phase)+.018*sin(phase*.39);
 p.yz*=1.+mantle*breath;
 float fin=smoothstep(.21,.49,abs(p.y))*smoothstep(.68,1.36,p.x);
 p.z+=fin*(.16*sin(3.27*oceanTime-6.1*p.x+abs(p.y)*2.)+.04*sin(p.y*11.+oceanTime));
 p.z+=.094*smoothstep(.49,1.7,p.x)*sin(phase*.73);
 return p;
 }`

// Arms and suckers must deform together to stay attached.
const wave = `
 attribute vec4 tendon;
 vec3 bend(vec3 p){
 float u=tendon.x,a=tendon.y;
 float t=oceanTime*tendon.z+tendon.w;
 float reach=u*u*(3.-2.*u);
 float curl=sin(t-4.2*u+.58*sin(t*.49))+sin(t*.47+u*5.)*.41;
 float wave=cos(t*.71-4.4*u+1.1);
 float whip=smoothstep(.51,1.,u)*sin(t*1.37-7.9*u);
 vec2 axis=vec2(cos(a),sin(a));
 p.yz+=axis*(reach*(.125*curl+.046*whip))+
 vec2(-axis.y,axis.x)*reach*(.087*wave+.03*whip);
 p.y+=reach*.093*sin(oceanTime*1.46-u*3.7);
 p.x+=reach*(.041*curl+.073*whip);
 return p;
 }`
export function cluster(parent, map, clock, giant = false) {
  const tissue = skin(
    map,
    clock,
    wave,
    flesh +
      (giant ? 'outgoingLight*=vec3(.59,.408,.339);' : '') +
      `
 float wet=smoothstep(.5,.52,vMapUv.x);
 outgoingLight=mix(outgoingLight,vec3(.49,.304,.205)*(.19+.46*facing)+.052*normal.y,wet);
 `,
    { roughness: 0.42 },
  )
  const xyz = [],
    uv = [],
    tendon = [],
    tri = []
  function surface(n, m, a, speed, phase, point) {
    const base = xyz.length / 3
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= m; j++) {
        const [p, u, s, t] = point(i / n, (tau * j) / m)
        xyz.push(p.x, p.y, p.z)
        uv.push(s, 1 - t)
        tendon.push(u, a, speed, phase)
        if (i < n && j < m) {
          const k = base + i * (m + 1) + j
          tri.push(k, k + 1, k + m + 1, k + 1, k + m + 2, k + m + 1)
        }
      }
  }
  for (let j = 0; j < 10; j++) {
    const long = j >= 8
    const a = long ? (j === 8 ? 0.25 : PI - 0.25) : (tau * (j + 0.5)) / 8
    const reach = giant
      ? long
        ? 4.05 + 0.23 * sin(j)
        : [1.39, 1.54, 1.24, 1.61, 1.09, 1.47, 1.73, 1.32][j]
      : long
        ? 1.61 + 0.07 * sin(j)
        : [0.78, 0.92, 0.71, 1.01, 0.89, 0.84, 0.96, 0.73][j]
    const phase = j * 2.39996
    const speed = (giant ? 0.62 : 1) * (1.13 + 0.37 * cos(7.21 * j) + 0.15 * sin(phase))
    const axis = new V(0, cos(a), sin(a)),
      side = new V(0, -sin(a), cos(a))
    const path = (u) => {
      const spread =
        (long ? 0.043 : 0.105) +
        (giant ? (long ? 0.243 : 0.307) : long ? 0.059 : 0.144) * Math.sin(u * 2.28) +
        u * 0.088 * sin(phase)
      const curl = (giant ? 0.19 : 0.14) * u * u * sin(phase + u * 5)
      return new V((giant ? -0.426 : -0.482) - reach * u, 0, 0)
        .addScaledVector(axis, spread + curl)
        .addScaledVector(side, 0.097 * u * u * sin(3 * u + phase))
    }
    function radius(u) {
      return (
        (giant ? 1.3 : 1) *
        (long
          ? 0.014 + 0.009 * (1 - u) + 0.031 * Math.exp(-((u - 0.889) ** 2) / 0.0041) - 0.013 * u ** 19
          : 0.071 * (1 - u) ** 0.82 + 0.002)
      )
    }
    function basis(u) {
      const t = path(u + 0.001)
        .sub(path(u - 0.001))
        .normalize()
      const across = t.clone().cross(axis).normalize()
      const inward = t.clone().cross(across).normalize()
      return [across, inward, t]
    }
    surface(82, 22, a, speed, phase, (u, q) => {
      const [cross, inside] = basis(u)
      const r = radius(u)
      const p = path(u)
        .addScaledVector(cross, r * cos(q))
        .addScaledVector(inside, r * sin(q) * 0.87)
      return [p, u, 0.021 + 0.432 * u, 0.716 + 0.081 * sin(q) + 0.06 * sin(phase)]
    })
    for (let row of [-1, 1])
      for (let k = 0; k < (long ? 6 : giant ? 19 : 13); k++) {
        const u = long ? 0.842 + 0.018 * k : 0.163 + (giant ? 0.034 : 0.05) * k + 0.009 * row
        const [cross, inside, tangent] = basis(u)
        const normal = inside
          .clone()
          .multiplyScalar(0.89)
          .addScaledVector(cross, row * 0.456)
          .normalize()
        const rad = radius(u)
        const start = path(u).addScaledVector(normal, 0.69 * rad)
        const base = normal.clone().cross(tangent).normalize()
        surface(5, 14, a, speed, phase, (v, q) => {
          const i = Math.round(v * 5)
          const radius = [0.175, 0.257, 0.322, 0.304, 0.19, 0.015][i] * rad
          const p = start.clone().addScaledVector(normal, rad * [0, 0.22, 0.34, 0.4, 0.39, 0.17][i])
          p.addScaledVector(base, radius * cos(q)).addScaledVector(tangent, radius * sin(q))
          return [p, u, i === 5 ? 0.22 : 0.78, 0.69]
        })
      }
  }
  const g = new T.BufferGeometry()
  for (const [key, values, n] of [
    ['position', xyz, 3],
    ['uv', uv, 2],
    ['tendon', tendon, 4],
  ])
    g.setAttribute(key, new T.Float32BufferAttribute(values, n))
  g.setIndex(tri)
  g.computeVertexNormals()
  const arms = new T.Mesh(g, tissue)
  arms.frustumCulled = false
  parent.add(arms)
}

export function squid(p, { rare }) {
  const clock = { value: 0 }
  const body = skin(rare, clock, jet, flesh, { roughness: 0.43 })
  const hull = [
    [-0.726, 0.031, 0.031],
    [-0.679, 0.119, 0.126],
    [-0.598, 0.183, 0.192],
    [-0.49, 0.234, 0.251],
    [-0.37, 0.252, 0.252],
    [-0.23, 0.223, 0.229],
    [-0.12, 0.184, 0.188],
    [0.016, 0.226, 0.23],
    [0.26, 0.31, 0.278],
    [0.51, 0.314, 0.269],
    [0.77, 0.277, 0.24],
    [1.08, 0.208, 0.184],
    [1.33, 0.111, 0.108],
    [1.51, 0.024, 0.029],
    [1.54, 0.001, 0.001],
  ]
  loft(
    p,
    body,
    hull,
    ([x, h, w], c, s, u, v) => {
      const root = 1 - T.MathUtils.smoothstep(x, -0.67, -0.44)
      const r = 1 - 0.061 * root * cos(8 * tau * v)
      return [x, h * s * r, w * c * r, 0.015 + 0.47 * u, 0.754 + 0.212 * s]
    },
    184,
    104,
  )
  const sail = skin(
    rare,
    clock,
    jet,
    flesh +
      `
 float vein=.5+.5*cos(localPos.x*127.+sin(localPos.y*23.));
 outgoingLight*=vec3(.77,.65,.66)*(.85+.15*vein);
 `,
    { roughness: 0.39, opacity: 0.84 },
  )
  for (const sign of [-1, 1]) {
    loft(
      p,
      sail,
      [
        [0.851, 0.104, 0.014],
        [0.937, 0.258, 0.039],
        [1.153, 0.438, 0.058],
        [1.27, 0.484, 0.061],
        [1.425, 0.371, 0.038],
        [1.524, 0.135, 0.013],
        [1.536, 0.016, 0.005],
      ],
      ([x, w, r], c, s, u) => {
        const y = w * (0.49 + 0.51 * c)
        return [x, y * sign, r * s + 0.079 * sin(y * 6.6), 0.51 + 0.464 * u, 0.518 + y * 0.89]
      },
      88,
      48,
    )
    const socket = new T.Mesh(
      new T.SphereGeometry(1, 60, 36),
      new T.MeshStandardMaterial({ color: 0x51212b, roughness: 0.44 }),
    )
    socket.position.set(-0.391, 0.022, 0.204 * sign)
    socket.scale.set(0.165, 0.17, 0.128)
    p.add(socket)
    const iris = new T.Mesh(
      new T.SphereGeometry(1, 64, 44),
      new T.MeshPhysicalMaterial({
        color: 0x03070c,
        roughness: 0.105,
        clearcoat: 1,
        clearcoatRoughness: 0.07,
      }),
    )
    iris.position.set(-0.413, 0.02, 0.26 * sign)
    iris.scale.set(0.131, 0.137, 0.111)
    p.add(iris)
    loft(
      p,
      body,
      [[0], [1]],
      (_, c, s, u) => {
        const a = u * tau,
          r = 0.126 + 0.011 * c
        return [
          -0.413 + r * cos(a),
          0.02 + r * sin(a),
          (0.292 + 0.009 * s) * sign,
          0.09 + 0.025 * s,
          0.77 + 0.094 * cos(a),
        ]
      },
      84,
      14,
    )
    const dot = new T.Mesh(
      new T.SphereGeometry(0.012, 16, 12),
      new T.MeshBasicMaterial({ color: 0xa7d3d9 }),
    )
    dot.position.set(-0.451, 0.081, 0.353 * sign)
    p.add(dot)
  }
  cluster(p, rare, clock)
  return (t) => (clock.value = t)
}
