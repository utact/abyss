import { squid } from './squid.js'
import { manta, angler } from './visitors.js'
import * as T from './three.module.min.js'
import { giant, crown } from './encounters.js'
import { gulp, bigfin } from './rare.js'
import { whale } from './shark.js'
import { mantles } from './mantles.js'
import { fishes } from './fishes.js'
import { amphipod, cucumber } from './benthos.js'
import { comb, phantom, hydra } from './jellies.js'

function glow(p, color, x, y, z, r) {
  const material = new T.ShaderMaterial({
    uniforms: { hue: { value: new T.Color(color) }, power: { value: 1 } },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `varying vec2 coord;
 void main(){coord=uv-.5;gl_Position=projectionMatrix*(modelViewMatrix*vec4(0.,0.,0.,1.)+vec4(position.xy,0.,0.));}`,
    fragmentShader: `uniform vec3 hue;uniform float power;varying vec2 coord;
 void main(){
 float d=length(coord);
 float a=exp(-d*17.)*.44+exp(-d*61.)*.68;
 gl_FragColor=vec4(hue,a*power*(1.-smoothstep(.17,.48,d)));
 #include <dithering_fragment>
 }`,
  })
  const m = new T.Mesh(new T.PlaneGeometry(r * 2.18, r * 2.18), material)
  m.raycast = () => {}
  m.renderOrder = 3
  m.position.set(x, y, z)
  p.add(m)
  return m
}
const builders = [
  (p, m) => whale(p, m.whale),
  (p, m) => comb(p, m.jellies),
  (p, m) => mantles(p, m.mantles, true, glow),
  (p, m) => fishes(p, m.fish, true, glow),
  (p, m) => phantom(p, m.jellies),
  (p, m) => mantles(p, m.mantles, false, glow),
  (p, m) => cucumber(p, m.cucumber),
  (p, m) => hydra(p, m.jellies),
  (p, m) => fishes(p, m.fish, false, glow),
  (p, m) => amphipod(p, m.amphipod),
  manta,
  squid,
  (p, m) => angler(p, m, glow),
  gulp,
  bigfin,
  giant,
  crown,
]
export function makeAnimal(i, textures) {
  const p = new T.Group()
  return { p, animate: builders[i](p, textures) }
}
