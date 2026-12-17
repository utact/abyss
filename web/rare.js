import * as T from './three.module.min.js'
import { loft, skin, patch } from './anatomy.js'
const { sin, cos, PI } = Math

function eyes(p, x, y, z, r) {
  const lens = new T.MeshPhysicalMaterial({ color: 0x040709, roughness: 0.13, clearcoat: 1 })
  for (const side of [-1, 1]) {
    const eye = new T.Mesh(new T.SphereGeometry(r, 32, 24), lens)
    eye.position.set(x, y, z * side)
    p.add(eye)
    const iris = new T.Mesh(
      new T.TorusGeometry(r * 0.84, r * 0.047, 10, 48),
      new T.MeshBasicMaterial({ color: 0x718885 }),
    )
    iris.position.set(x, y, (z + r * 0.54) * side)
    p.add(iris)
    const glint = new T.Mesh(
      new T.SphereGeometry(r * 0.1, 12, 8),
      new T.MeshBasicMaterial({ color: 0xcbf5ff }),
    )
    glint.position.set(x - r * 0.37, y + r * 0.37, (z + r * 0.88) * side)
    p.add(glint)
  }
}
export function gulp(p, { rare }) {
  const clock = { value: 0 },
    aperture = { value: 0 }
  const rig = `
 uniform float aperture;
 vec3 bend(vec3 p){
 float tail=smoothstep(-.11,3.48,p.x);
 p.z+=tail*.92*sin(oceanTime*2.04-2.31*p.x);
 p.y+=tail*.52*cos(oceanTime*1.24-1.96*p.x);
 float jaw=1.-smoothstep(-.129,.009,p.y);
 float angle=jaw*aperture*(1.-smoothstep(-.32,.04,p.x));
 float x=p.x+.23,y=p.y+.07;
 p.xy=vec2(x*cos(angle)-y*sin(angle)-.23,x*sin(angle)+y*cos(angle)-.07);
 p.z*=1.+.27*aperture*jaw*smoothstep(.0,.38,-p.x);
 return p;
 }`
  function tissue(shade, params = {}) {
    const m = skin(rare, clock, rig, shade, params)
    const compile = m.onBeforeCompile
    m.onBeforeCompile = function (s, r) {
      compile.call(this, s, r)
      s.uniforms.aperture = aperture
    }
    return m
  }
  // The outer skin and mouth lining share the lip ring to prevent gaps.
  const pouch = tissue(
    `
 float facing=abs(dot(normal,normalize(vViewPosition)));
 float rim=pow(1.-facing,2.8);
 float inside=smoothstep(.475,.536,vMapUv.x);
 float lip=exp(-abs(vMapUv.x-.5)*82.);
 float pocket=1.-smoothstep(.52,.88,vMapUv.x);
 float specular=pow(max(0.,dot(normal,normalize(vec3(.18,.55,.81)))),43.);
 vec3 pigment=mix(outgoingLight,sampleColor.rgb,.37)*.61+vec3(.023,.054,.079)*rim;
 vec3 lining=sampleColor.rgb*vec3(.39,.23,.22)*pocket*pocket;
 outgoingLight=mix(pigment,lining,inside)+lip*vec3(.059,.041,.046)+specular*.084;
 `,
    { roughness: 0.46 },
  )
  const rings = [
    [3.49, 3.49, 0.184, 0.175, 0.003, 0.013],
    [2.83, 2.83, 0.166, 0.118, 0.017, 0.045],
    [1.75, 1.75, 0.153, 0.042, 0.054, 0.087],
    [0.78, 0.78, 0.207, -0.033, 0.099, 0.146],
    [0.33, 0.33, 0.25, -0.109, 0.174, 0.194],
    [0.06, 0.06, 0.274, -0.226, 0.24, 0.224],
    [-0.31, -0.19, 0.299, -0.356, 0.326, 0.263],
    [-0.86, -0.36, 0.264, -0.431, 0.384, 0.31],
    [-1.34, -0.52, 0.228, -0.403, 0.39, 0.354],
    [-1.64, -0.617, 0.178, -0.315, 0.37, 0.402],
    [-1.81, -0.69, 0.094, -0.23, 0.352, 0.453],
    [-1.859, -0.716, 0.044, -0.161, 0.334, 0.479],
    [-1.862, -0.722, 0.013, -0.126, 0.32, 0.5],
    [-1.835, -0.71, -0.006, -0.111, 0.303, 0.518],
    [-1.69, -0.658, -0.017, -0.108, 0.278, 0.567],
    [-1.36, -0.531, -0.01, -0.118, 0.239, 0.638],
    [-0.97, -0.414, 0.008, -0.122, 0.177, 0.719],
    [-0.61, -0.33, 0.02, -0.122, 0.117, 0.816],
    [-0.31, -0.269, 0.008, -0.108, 0.063, 0.903],
    [-0.207, -0.207, -0.046, -0.046, 0, 0.966],
  ]
  const section = ([snout, corner, top, base, width, layer], c, s) => {
    const x = snout + (corner - snout) * c * c
    const ripple = 0.013 * sin(21 * x + 3 * s) * Math.max(0, 1 - Math.abs(layer - 0.34) * 9)
    const y = 0.5 * (top + base) + 0.5 * (top - base) * s + ripple * (1 - s) * 0.5
    return [x, y, width * c, layer, 0.251 + 0.222 * s]
  }
  loft(p, pouch, rings, section, 272, 144)
  eyes(p, -1.522, 0.126, 0.164, 0.039)
  const fin = tissue('outgoingLight*=vec3(.07,.09,.12);', { opacity: 0.65, transparent: true })
  for (const side of [-1, 1])
    patch(p, fin, 124, 24, (u, v) => {
      const x = 0.13 + u * 3.27
      return [
        x,
        0.093 + 0.076 * u * u + side * (0.082 * (1 - u) + 0.154 * sin(PI * u)) * v,
        0.012 * sin(u * 31) * v,
        0.51 + 0.47 * u,
        0.52 + 0.46 * v,
      ]
    })
  const beacon = tissue('outgoingLight=vec3(.8,.1,.19)*(.58+.37*sin(oceanTime*2.8));')
  loft(
    p,
    beacon,
    [
      [3.39, 0.003],
      [3.46, 0.024],
      [3.52, 0],
    ],
    ([x, r], c, s) => [x, 0.176 + r * s, r * c, 0, 0],
    18,
    18,
  )
  return (t, local, focus) => {
    const bite =
      T.MathUtils.smoothstep(local, -0.88, 0.24) * (1 - T.MathUtils.smoothstep(local, 0.49, 1.28))
    aperture.value = T.MathUtils.lerp(0.01 + 0.32 * bite, 0.16 + 0.13 * sin(t * 1.55), focus)
    clock.value = t
  }
}
export function bigfin(p, { rare }) {
  const clock = { value: 0 }
  const rig = `
 vec3 bend(vec3 p){
 float w=length(p.xz);
 if(p.y>1.13){
 p.z+=.38*w*smoothstep(.1,.48,w)*sin(3.7*oceanTime-6.*p.y-2.9*w);
 p.y+=.078*w*smoothstep(.1,.42,w)*cos(oceanTime*3.7-3.1*w);
 }else{
 float thread=1.-smoothstep(-2.1,.86,p.y);
 float elbow=atan(p.z,p.x);
 float lag=sin(3.*elbow)+.48*cos(5.*elbow);
 p.x+=thread*.22*sin(p.y*2.6+oceanTime*1.85+p.z*3.+lag);
 p.z+=thread*.17*cos(p.y*1.8+oceanTime+p.x*4.-lag*1.5);
 p.y+=.068*w*sin(oceanTime*2.7+p.z)*(1.-smoothstep(.63,.85,p.y));
 }
 return p;
 }`
  const shade = `outgoingLight=mix(sampleColor.rgb,outgoingLight,.44)*vec3(.52,.65,.79);
 outgoingLight+=vec3(.05,.09,.1)*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);`
  const mat = skin(rare, clock, rig, shade, { roughness: 0.45 })
  const sail = skin(rare, clock, rig, shade, { opacity: 0.73, transparent: true })
  loft(
    p,
    mat,
    [
      [0.825, 0.04],
      [0.89, 0.161],
      [1, 0.192],
      [1.17, 0.124],
      [1.38, 0.192],
      [1.61, 0.209],
      [1.92, 0.14],
      [2.24, 0.02],
    ],
    ([y, r], c, s, u, v) => [r * c, y, r * s, 0.04 + 0.39 * v, 0.51 + 0.47 * u],
    90,
    60,
  )
  eyes(p, 0.013, 1, 0.153, 0.085)
  for (let side of [-1, 1])
    patch(p, sail, 88, 46, (u, v) => {
      const w = 0.91 * Math.pow(sin(PI * u), 0.71)
      return [
        side * (0.04 + v * w),
        1.33 + 0.91 * u + 0.14 * v * w,
        0.08 * sin(PI * u) * sin(v * PI),
        0.512 + 0.47 * u,
        0.51 + 0.47 * v,
      ]
    })
  for (let j = 0; j < 10; j++) {
    const a = (Math.PI * 2 * j) / 10 + 0.23
    const L = 0.87 + 0.32 * sin(j * 7.73)
    const H = -2.42 + 0.27 * cos(j * 1.83)
    const rows = [
      [0.042, 0.984, 0.035],
      [0.113, 0.86, 0.046],
      [0.23, 0.71, 0.034],
      [L * 0.74, 0.58, 0.025],
      [L, 0.55, 0.021],
      [L + 0.043, 0.47, 0.018],
      [L + 0.06, -0.04, 0.014],
      [L + 0.11, H * 0.55, 0.011],
      [L + 0.17, H, 0.003],
    ]
    loft(
      p,
      mat,
      rows,
      ([w, y, r], c, s, u, v) => {
        const k = T.MathUtils.smoothstep(u, 0.28, 0.68) * PI * 0.5
        const axis = w + r * c * sin(k)
        return [
          axis * cos(a) - r * s * sin(a),
          y + r * c * cos(k),
          axis * sin(a) + r * s * cos(a),
          0.03 + 0.34 * v,
          0.53 + 0.44 * u,
        ]
      },
      132,
      12,
    )
  }
  return (t) => (clock.value = t)
}
