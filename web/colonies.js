import * as T from './three.module.min.js'
const { sin, cos, PI } = Math,
  tau = PI * 2

function animals() {
  let seed = 1871
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const individuals = []
  // Vertical station, offset, colour, count, span, size.
  const habitats = [
    [1.12, -0.54, 0x74cdff, 4, 0.22, 0.58],
    [2.53, 0.65, 0xf68968, 3, 0.17, 0.54],
    [3.84, -0.58, 0x848ccc, 3, 0.27, 0.42],
    [5.22, 0.63, 0xd09676, 3, 0.22, 0.62],
    [6.94, -0.64, 0xf24b2a, 5, 0.21, 0.71],
    [7.8, 0.7, 0xce4c3a, 3, 0.24, 0.38],
  ]
  for (const [at, x, c, n, spread, scale] of habitats) {
    for (let i = 0; i < n; i++) {
      const close = i === 0
      individuals.push({
        at: at + (rnd() - 0.5) * (close ? 0.18 : 1.07),
        x: x + (rnd() - 0.5) * spread * 2,
        y: (rnd() - 0.5) * 4.5,
        phase: rnd() * tau,
        speed: 0.69 + rnd() * 0.71,
        z: close ? -4.9 - rnd() * 2 : -7 - rnd() * 7,
        size: scale * (close ? 1 : 0.29 + rnd() * 0.48),
        color: new T.Color(c),
        long: at < 2.6 ? 1 : 0.6,
      })
    }
  }
  return individuals
}
function medusaShape() {
  const positions = [],
    index = []
  function ribbon(n, m, id, fn) {
    const start = positions.length / 3
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        const [u, v] = fn(i / n, j / m)
        positions.push(u, v, id)
        if (j < m && i < n) {
          const k = start + i + j * (n + 1)
          index.push(k, k + 1, k + n + 1, k + n + 1, k + 1, k + n + 2)
        }
      }
  }
  ribbon(48, 13, 0, (a, u) => [a * tau, u])
  ribbon(40, 10, 1, (a, u) => [a * tau, u])
  for (let i = 0; i < 28; i++) ribbon(1, 26, 2 + i, (s, u) => [s - 0.5, u])
  for (let i = 0; i < 4; i++) ribbon(4, 24, 32 + i, (s, u) => [s - 0.5, u])
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setIndex(index)
  return g
}
export function colonies(scene, atlas) {
  const jellies = animals()
  const g = medusaShape()
  const batch = 14
  g.instanceCount = batch
  const attr = (name, n) => {
    const a = new T.InstancedBufferAttribute(new Float32Array(batch * n), n)
    g.setAttribute(name, a)
    return a
  }
  const center = attr('center', 4),
    tint = attr('tint', 4),
    motion = attr('motion', 4)
  const material = new T.ShaderMaterial({
    uniforms: { tissue: { value: atlas } },
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
 attribute vec4 center,tint,motion;
 varying vec4 color;
 varying vec3 field;
 void main(){
 float a=position.x,u=position.y,id=position.z;
 float phase=motion.x, pulse=sin(phase*2.5);
 float r=.64+.095*pulse;
 vec3 p;
 vec3 hue=tint.rgb;
 float opacity=1.;
 float shine=0.;
 if(id<1.5){
 float b=u*1.73;
 float edge=sin(a*16.);
 float rad=r*sin(b)*(1.+.052*edge*pow(u,5.));
 p=vec3(rad*cos(a),.61*cos(b)*(1.-.14*pulse)+.033*edge*u*u,rad*sin(a));
 float rib=pow(max(0.,cos(a*16.+.16*sin(u*7.))),16.);
 float fresnel=pow(1.-abs(dot(normalize(p),vec3(0.,.13,1.))),3.);
 shine=.17+fresnel*.58+rib*.28+.57*smoothstep(.94,1.,u);
 if(id>.5){
 p*=vec3(.57,.73,.57);
 p.y+=.08;
 p.xz*=.8+.2*cos(a*4.);
 shine=.22+.23*sin(a*8.)+.29*sin(b*1.4);
 hue=mix(hue,vec3(1.,.75,.57),.26);
 }
 }else{
 bool lace=id>31.;
 float angle=lace?(id-32.)*1.570796:(id-2.)*.224399;
 float drift=u*4.8-phase*1.53+id*.41;
 float len=lace?1.21:1.08+fract(sin(id*17.)*932.)*1.08;
 len*=motion.y;
 float base=lace?.17:r;
 float rad=base*(1.-.62*u)+.076*sin(drift)+.06*sin(drift*2.41)*u;
 p=vec3(rad*cos(angle),-.074-u*len,rad*sin(angle));
 p.x+=u*(.27*sin(phase+u*5.)+.23*u);
 p.z+=u*.13*cos(phase+u*5.);
 float width=lace?.285*(1.-u*u):.019*(1.-u*.78);
 p.x+=a*width*(lace?cos(drift*2.):1.);
 p.z+=a*width*sin(drift*2.);
 if(lace)p.y+=.073*sin(u*33.+a*3.);
 shine=(lace?.32:.74)*(1.-u*.92);
 }
 float c=cos(motion.z),s=sin(motion.z);
 p.xy=mat2(c,s,-s,c)*p.xy;
 p.yz=mat2(.94,.342,-.342,.94)*p.yz;
 color=vec4(mix(hue,vec3(1.),.12*shine),shine*tint.a);
 field=position;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(center.xyz+center.w*p,1.);
 }`,
    fragmentShader: `
 varying vec4 color;
 varying vec3 field;
 uniform sampler2D tissue;
 void main(){
 vec2 lookup=vec2(1301.+142.*sin(field.y*1.6)*cos(field.x),1024.-(24.+field.y*132.));
 vec3 detail=texture2D(tissue,lookup/vec2(1536.,1024.)).rgb;
 float film=field.z<1.5?.47+.69*detail.r:1.;
 float fringe=field.z>1.5?1.-smoothstep(.2,.51,abs(field.x)):.93;
 gl_FragColor=vec4(color.rgb,color.a*fringe*.59*film);
 }`,
  })
  material.forceSinglePass = true
  const mesh = new T.Mesh(g, material)
  mesh.frustumCulled = false
  mesh.renderOrder = 1
  scene.add(mesh)
  return (t, pos, aspect, focus) => {
    let k = 0
    for (let a of jellies) {
      const f = pos - a.at
      if (Math.abs(f) > 1.74) continue
      const phase = a.phase + t * a.speed
      const x = a.x * 3.54 * aspect * (1 - a.z * 0.1) + sin(phase * 0.33) * 1.05
      const y = a.y + f * 5.2 + 0.5 * sin(phase * 0.52) + 0.055 * sin(phase * 2.5)
      const z = a.z + 0.93 * sin(phase * 0.24)
      if (Math.abs(y) > 5.5 - z * 0.36 || k === batch) continue
      const clearance = T.MathUtils.smoothstep(
        Math.abs(x / (aspect * 3.54 * (1 - z * 0.1)) + 0.79) + Math.abs(y) * 0.19,
        0.14,
        0.53,
      )
      const intensity =
        (0.12 + 0.88 * clearance) *
        (1 - T.MathUtils.smoothstep(Math.abs(f), 0.14, 0.84)) *
        (1 - 0.83 * focus) *
        (0.54 + z * 0.025)
      center.setXYZW(k, x, y, z, a.size * (0.84 + 0.13 * Math.min(aspect, 1.65)))
      tint.setXYZW(k, a.color.r, a.color.g, a.color.b, intensity * 0.54)
      motion.setXYZW(k, phase, a.long, 0.53 * sin(phase * 0.31) + 0.17, 0)
      k++
    }
    g.instanceCount = k
    center.needsUpdate = tint.needsUpdate = motion.needsUpdate = true
  }
}
