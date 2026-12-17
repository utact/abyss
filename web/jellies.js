import * as T from './three.module.min.js'
import { loft, patch, skin } from './anatomy.js'
const { cos, sin, PI } = Math
const tau = PI * 2
const tissue = `
 float facing=abs(dot(normalize(vViewPosition),normal));
 float rim=pow(1.-facing,2.1);
 vec3 pigment=sampleColor.rgb;
 outgoingLight=mix(pigment,outgoingLight,.29)*vec3(1.16,.91,.97)+rim*vec3(.073,.039,.051);
 diffuseColor.a*=.71+.29*rim;
 `
const pulse = `
 vec3 bend(vec3 p){
 float q=length(p.xz);
 float theta=atan(p.z,p.x);
 float wave=oceanTime*1.52-q*1.55;
 p.xz*=1.+.088*sin(wave);
 p.y+=.082*cos(wave)+.016*cos(theta*4.+oceanTime);
 return p;
 }`
export function comb(p, map) {
  const clock = { value: 0 }
  const gel = skin(
    map,
    clock,
    `
 vec3 bend(vec3 p){
 float u=oceanTime*1.37-p.y*2.;
 return vec3(p.x*(1.+.037*sin(u)),p.y*(1.+.021*cos(u)),p.z*(1.+.056*sin(u+.3)));
 }`,
    tissue +
      `
 float iridescence=pow(smoothstep(.14,.61,max(sampleColor.b,sampleColor.g)),.73);
 float moving=sin(localPos.y*56.+oceanTime*7.8);
 vec3 spectrum=.49+.5*cos(vec3(0.,2.09,4.18)+oceanTime*2.1+localPos.y*10.1);
 float lane=pow(abs(cos(4.*atan(localPos.z,localPos.x))),82.);
 float cascade=pow(.5+.5*cos(6.4*localPos.y+3.9*oceanTime),4.);
 outgoingLight+=spectrum*(iridescence*(.53+.47*moving)+lane*(.14+.9*cascade));
 outgoingLight+=vec3(.015,.075,.108)*lane;
 outgoingLight+=vec3(.012,.011,.04)*rim;
 `,
    { transparent: true, opacity: 0.94, roughness: 0.39, depthWrite: false },
  )
  const ribs = [
    [145, 18],
    [154, 31],
    [189, 76],
    [263, 143],
    [368, 195],
    [504, 218],
    [652, 192],
    [774, 126],
    [848, 64],
    [884, 10],
  ]
  loft(
    p,
    gel,
    ribs,
    ([y, r], c, s, u, v) => {
      const a = v * tau,
        w = r * (1 + 0.047 * sin(8 * a + 1.57))
      return [(c * w) / 226, (510 - y) / 226, (s * w) / 226, (239 + c * r * 0.955) / 1536, y / 1024]
    },
    172,
    160,
  )
  const heart = skin(map, clock, pulse, tissue, { transparent: true, opacity: 0.65, roughness: 0.63 })
  loft(
    p,
    heart,
    [
      [345, 1],
      [438, 98],
      [590, 149],
      [725, 113],
      [811, 20],
    ],
    ([y, r], c, s) => {
      const radius = r * (1 + 0.14 * cos(c * 12 + y * 0.015))
      return [
        (c * radius) / 228,
        (510 - y) / 220,
        (s * radius) / 220,
        (239 + c * r * 0.82) / 1536,
        y / 1024,
      ]
    },
    74,
    94,
  )
  return (t) => {
    clock.value = t
    p.rotation.z = 0.31 + 0.13 * sin(t * 0.41)
    p.rotation.y += 0.29 * sin(t * 0.51)
  }
}

export function phantom(p, map) {
  const clock = { value: 0 }
  const bell = skin(map, clock, pulse, tissue, { transparent: true, opacity: 0.98, roughness: 0.56 })
  const outline = [
    [9, 1],
    [26, 89],
    [66, 151],
    [122, 199],
    [171, 234],
    [196, 262],
    [216, 281],
    [229, 267],
  ]
  loft(
    p,
    bell,
    outline,
    ([y, r], c, s, u, v) => {
      const a = v * tau,
        edge = u ** 3
      const R = r * (1 + 0.044 * edge * cos(a * 21))
      const Y = y + edge * (16 * sin(8 * a) + 8 * cos(19 * a))
      return [
        (R * c) / 239,
        (483 - Y) / 239,
        (R * s) / 239,
        (764 + c * r * 0.886) / 1536,
        (y * 0.82 + 9) / 1024,
      ]
    },
    84,
    224,
  )
  const silk = skin(
    map,
    clock,
    `
 vec3 bend(vec3 p){
 float s=clamp((1.34-p.y)/3.68,0.,1.);
 float phase=oceanTime*.87-10.*s+p.x*2.6+p.z*3.;
 p.x+=s*(.36*sin(phase)+.21*sin(phase*.46+p.z)-.16);
 p.z+=s*.22*cos(phase*1.28);
 p.y+=.054*cos(phase)+.032*s*sin(phase*2.18);
 return p;
 }`,
    tissue +
      `
 outgoingLight+=vec3(.086,.005,.011)*pow(1.-facing,1.8);
 `,
    { transparent: true, opacity: 0.8, roughness: 0.56, depthWrite: false },
  )
  for (let j = 0; j < 4; j++) {
    const a = (tau * j) / 4 + 0.32
    patch(p, silk, 168, 44, (u, v) => {
      const q = u * 11 + j * 1.48
      const r = 0.372 + 0.126 * sin(q)
      const width = 0.58 * (0.68 + 0.24 * cos(q * 1.45)) * (1 - u ** 6)
      const twist = q * 0.51 + cos(q * 0.72) * 0.72
      const edge = (v - 0.5) * width
      const x = cos(a) * r + cos(twist) * edge + 0.039 * cos(v * 18 + q)
      const z = sin(a) * r + sin(twist) * edge + 0.035 * sin(v * 22 + u * 26)
      const y = 1.31 - u * (3.28 + 0.26 * sin(j * 4)) + 0.041 * cos(q * 2.6 + v * 7)
      const py = 261 + u * 711
      const px = 749 + 42 * sin(u * 11.3) + 74 * (v - 0.5)
      return [x, y, z, px / 1536, py / 1024]
    })
  }
  return (t) => (clock.value = t)
}

export function hydra(p, map) {
  const clock = { value: 0 }
  const bell = skin(map, clock, pulse, tissue, {
    transparent: true,
    opacity: 0.85,
    roughness: 0.37,
    depthWrite: false,
  })
  loft(
    p,
    bell,
    [
      [24, 2],
      [32, 52],
      [57, 91],
      [88, 123],
      [126, 146],
      [149, 151],
      [162, 147],
    ],
    ([y, r], c, s, u, v) => {
      const q = v * tau
      const R = r * (1 + 0.024 * cos(24 * q) * u * u)
      return [(c * R) / 182, (296 - y) / 182, (s * R) / 182, (1301 + c * r * 0.96) / 1536, y / 1024]
    },
    72,
    192,
  )
  const organ = skin(map, clock, pulse, tissue, { roughness: 0.53 })
  for (let j = 0; j < 8; j++) {
    const q = (tau * j) / 8
    loft(
      p,
      organ,
      [
        [0, 0.02],
        [0.2, 0.071],
        [0.65, 0.103],
        [0.91, 0.06],
        [1, 0.001],
      ],
      ([u, r], c, s) => {
        return [
          cos(q) * 0.35 + r * c,
          1.32 - u * 0.46,
          sin(q) * 0.35 + r * s,
          (1253 + 11 * c) / 1536,
          (78 + 39 * u) / 1024,
        ]
      },
      32,
      22,
    )
  }
  const tentacles = 96,
    segments = 84
  const geometry = new T.BufferGeometry()
  const coords = [],
    idx = []
  for (let j = 0; j < tentacles; j++) {
    const a = (tau * j) / tentacles
    const length = 1.39 + 0.7 * (1 + sin(47 * j)) + (j % 7 === 0 ? 0.47 : 0)
    for (let i = 0; i <= segments; i++) {
      const u = i / segments
      coords.push(a, u, length)
      let q = j * (segments + 1) + i
      if (i < segments) idx.push(q, q + 1)
    }
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
  geometry.setIndex(idx)
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { oceanTime: clock },
    vertexShader: `uniform float oceanTime;
 varying float alpha;
 void main(){
 float a=position.x,u=position.y;
 float phase=1.52*oceanTime-4.7*u;
 float r=.807*(1.+.088*sin(phase-1.25))+u*.75+.15*sin(phase*1.47+a*4.)*u;
 float x=cos(a)*r+.24*u*sin(7.*u-oceanTime+a);
 float y=.736-position.z*pow(u,1.23)+.082*cos(phase-1.25)+.016*cos(4.*a+oceanTime);
 float z=sin(a)*r+.146*u*sin(phase*2.+a*3.);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(x,y,z,1.);
 alpha=(.31+.16*cos(a*23.))*(1.-u*u);
 }`,
    fragmentShader: `varying float alpha;void main(){gl_FragColor=vec4(.83,.19,.085,alpha);
 #include <dithering_fragment>
 }`,
  })
  const threads = new T.LineSegments(geometry, mat)
  threads.frustumCulled = false
  threads.raycast = () => {}
  p.add(threads)
  return (t) => {
    clock.value = t
    p.rotation.x = 0.29 + 0.18 * sin(t * 0.64)
  }
}
