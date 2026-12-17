import { webbing } from './webbing.js'
import * as T from './three.module.min.js'
import { loft, skin } from './anatomy.js'
const { sin, cos, PI } = Math
const tau = PI * 2
const motion = `
 vec3 bend(vec3 p){
 float f=max(0.,-p.y+.369);
 float theta=atan(p.z,p.x);
 float phase=theta*3.+1.71*sin(theta*2.);
 float delay=f*f*(.68+.46*cos(phase));
 float w=1.+.029*sin(1.6*oceanTime-p.y*2.)+.081*f*sin(1.79*oceanTime-2.1*f+theta+delay*.47);
 p.xz*=w;
 p.y+=.096*f*sin(2.14*oceanTime+theta*2.-f*2.);
 p.x+=.056*f*f*sin(1.45*oceanTime-f*1.7);
 float tip=smoothstep(1.12,2.19,f);
 p.z+=tip*.108*sin(2.3*oceanTime-delay+phase);
 p.y+=tip*.092*cos(1.48*oceanTime-delay*1.17+phase);
 return p;
 }`
const velvet = `
 float edge=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);
 float light=.76+.24*normal.y;
 outgoingLight=mix(sampleColor.rgb*light,outgoingLight,.38)*vec3(.92,.85,.89)+vec3(.079,.085,.095)*edge;
 `
const pulse = `
 vec3 bend(vec3 p){
 float v=max(0.,abs(p.x)-.34);
 float phase=oceanTime*2.46-2.34*v+p.y*1.4;
 float delta=.31*sin(phase);
 float a=cos(delta),b=sin(delta);
 float height=p.y-.87;
 float free=smoothstep(.32,.67,abs(p.x));
 p.x=sign(p.x)*(abs(p.x)+free*(v*(a-1.)-height*b));
 p.y+=free*(height*(a-1.)+v*b);
 p.z+=.11*sin(phase)*v;
 return p;
 }`
export function mantles(p, map, vampire, glow) {
  const clock = { value: 0 }
  const relief = `
 float u=armInfo.x;
 float underside=smoothstep(.12,.36,u)*(1.-smoothstep(.8,.97,u))*smoothstep(.32,.8,-armInfo.y);
 vec2 d=vec2(fract(u*10.5)-.5,armInfo.z*.67);
 float cup=length(d);
 float edgeLight=exp(-43.*abs(cup-.202));
 float socket=1.-smoothstep(.121,.19,cup);
 outgoingLight*=1.-.37*socket*underside;
 outgoingLight+=vec3(.155,.084,.046)*edgeLight*underside;
 `
  const tissue = skin(map, clock, motion, velvet + relief, { roughness: 0.65 })
  const compile = tissue.onBeforeCompile
  tissue.onBeforeCompile = function (s, r) {
    compile.call(this, s, r)
    s.vertexShader =
      'attribute vec3 arm; varying vec3 armInfo;\n' +
      s.vertexShader.replace('localPos=origin;', 'localPos=origin;armInfo=arm;')
    s.fragmentShader = 'varying vec3 armInfo;\n' + s.fragmentShader
  }
  const fins = skin(map, clock, pulse, velvet, { transparent: true, opacity: 0.88, roughness: 0.51 })
  const axis = vampire ? 398 : 1149
  const base = vampire ? 396 : 466
  const scale = vampire ? 298 : 267
  const mantle = vampire
    ? [
        [40, 2, 2],
        [51, 35, 37],
        [90, 79, 77],
        [142, 103, 99],
        [211, 116, 109],
        [270, 113, 111],
        [307, 119, 103],
        [350, 109, 98],
        [398, 139, 120],
        [463, 201, 167],
        [540, 248, 211],
        [629, 274, 244],
        [728, 268, 244],
      ]
    : [
        [123, 2, 2],
        [132, 46, 50],
        [163, 93, 94],
        [231, 133, 129],
        [309, 161, 158],
        [376, 168, 156],
        [418, 173, 152],
        [474, 210, 182],
        [543, 260, 224],
        [614, 287, 243],
        [712, 278, 242],
      ]
  const form = (row, c, s, u, q) => {
    const [y, r, w] = row
    const a = q * tau
    const f = T.MathUtils.smoothstep(y, base - 98, base + 195)
    const fluting = cos(8 * a + PI)
    const pleat = (vampire ? 0.114 : 0.13) * fluting * f
    const x = r * c * (1 + pleat)
    const z = w * s * (1 + pleat)
    const bottom = f * f * (vampire ? 45 : 58) * fluting
    const outY = y + bottom
    const hideEye =
      T.MathUtils.smoothstep(y, base - 181, base - 123) *
      (1 - T.MathUtils.smoothstep(y, base - 38, base - 3))
    const uu = axis + r * c * ((vampire ? 0.91 : 0.893) - hideEye * 0.273)
    const vv = y + bottom * 0.58
    return [x / scale, (base - outY) / scale, z / scale, uu / 1536, vv / 1024]
  }
  const ends = webbing(p, tissue, mantle, form, vampire, axis, base)
  for (const side of [-1, 1]) {
    const rows = vampire
      ? [
          [49, 139, 166, 7],
          [77, 121, 146, 11],
          [118, 122, 157, 23],
          [172, 96, 169, 22],
          [207, 117, 157, 16],
          [226, 130, 137, 1],
        ]
      : [
          [90, 229, 261, 13],
          [124, 163, 293, 22],
          [175, 115, 319, 29],
          [223, 89, 323, 36],
          [281, 99, 296, 29],
          [314, 142, 255, 18],
          [325, 199, 214, 1],
        ]
    loft(
      p,
      fins,
      rows,
      ([x, top, end, r], c, s) => {
        const y = (top + end + (end - top) * c) * 0.5
        const wave = 0.062 * cos(5 * c + x / 70)
        const uvx = vampire ? 398 + x : 1149 + x
        return [
          (side * x) / scale,
          (base - y) / scale,
          ((r * s) / scale + wave) * 0.81,
          uvx / 1536,
          (y - 2 * c) / 1024,
        ]
      },
      96,
      52,
    )
    const group = new T.Group()
    group.position.set(side * (vampire ? 0.321 : 0.533), vampire ? 0.276 : 0.264, vampire ? 0.21 : 0.309)
    group.rotation.y = side * 0.89
    const eye = new T.Mesh(
      new T.SphereGeometry(1, 56, 38),
      new T.MeshPhysicalMaterial({
        color: vampire ? 0x032747 : 0x231224,
        roughness: 0.17,
        clearcoat: 0.89,
        clearcoatRoughness: 0.12,
      }),
    )
    const r = vampire ? 0.104 : 0.062
    eye.scale.set(r * 0.89, r * 1.18, r * 0.76)
    group.add(eye)
    const glint = new T.Mesh(
      new T.SphereGeometry(0.011, 12, 10),
      new T.MeshBasicMaterial({ color: 0x92c6e1 }),
    )
    glint.position.set(-r * 0.23, r * 0.46, r * 0.65)
    group.add(glint)
    p.add(group)
  }
  const tips = []
  if (vampire)
    ends.forEach((anchor, j) => {
      if (j % 2 === 0)
        tips.push({ anchor, glowDot: glow(p, 0x79dbff, anchor.x, anchor.y, anchor.z, 0.27) })
    })
  return (t) => {
    clock.value = t
    for (const { glowDot, anchor } of tips) {
      const { x, y, z } = anchor
      const f = Math.max(0, -y + 0.369),
        theta = Math.atan2(z, x)
      const phase = theta * 3 + 1.71 * sin(theta * 2),
        delay = f * f * (0.68 + 0.46 * cos(phase)),
        tip = T.MathUtils.smoothstep(f, 1.12, 2.19)
      const w =
        1 + 0.029 * sin(1.6 * t - y * 2) + 0.081 * f * sin(1.79 * t - 2.1 * f + theta + delay * 0.47)
      glowDot.position.set(
        x * w + 0.056 * f * f * sin(1.45 * t - f * 1.7),
        y +
          0.096 * f * sin(2.14 * t + theta * 2 - f * 2) +
          tip * 0.092 * cos(1.48 * t - delay * 1.17 + phase),
        z * w + tip * 0.108 * sin(2.3 * t - delay + phase),
      )
      glowDot.material.uniforms.power.value = 0.41 + 0.31 * cos(t * 2 + theta)
    }
  }
}
