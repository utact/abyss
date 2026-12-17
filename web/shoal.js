import * as T from './three.module.min.js'
const { cos, sin, PI } = Math
function fishShape() {
  const points = [],
    indices = []
  for (let j = 0; j <= 22; j++) {
    const u = j / 22
    const r = (0.013 + 0.159 * sin(u * PI) ** 0.78 * (1.45 - u)) * (j === 0 ? 0 : 1)
    for (let k = 0; k < 12; k++) {
      const angle = (PI * k) / 6
      points.push(0.47 - u * 0.93, r * cos(angle), r * 0.51 * sin(angle))
      const a = j * 12 + k,
        b = j * 12 + ((k + 1) % 12)
      if (j < 22) indices.push(a, b, b + 12, a, b + 12, a + 12)
    }
  }
  function tri(a, b, c) {
    let n = points.length / 3
    points.push(...a, ...b, ...c)
    indices.push(n, n + 1, n + 2)
  }
  for (let k of [-1, 1]) {
    tri([-0.38, 0, 0], [-0.63, 0.19 * k, 0], [-0.535, 0, 0])
    tri([-0.1, 0.02, 0], [0.12, 0.02, 0], [-0.16, -0.06, 0.23 * k])
  }
  tri([-0.23, 0.08, 0], [0.08, 0.12, 0], [-0.16, 0.235, 0])
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setIndex(indices)
  return g
}
export function shoal(scene, sim, skin) {
  const g = fishShape()
  const schools = 6,
    members = 48
  const stream = new T.InstancedInterleavedBuffer(new Float32Array(schools * members * 8), 8)
  g.setAttribute('place', new T.InterleavedBufferAttribute(stream, 4, 0))
  g.setAttribute('velocity', new T.InterleavedBufferAttribute(stream, 4, 4))
  g.instanceCount = schools * members
  const uniforms = {
    atlas: { value: skin },
    clock: { value: 0 },
    travel: { value: 0 },
    focus: { value: 0 },
  }
  const mat = new T.ShaderMaterial({
    uniforms,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    vertexShader: `
 attribute vec4 place,velocity;
 uniform float clock,travel,focus;
 varying vec4 shade;
 varying vec3 local;
 void main(){
 float g=floor(float(gl_InstanceID)/48.);
 float at=g<3.?g*.8:2.4+(g-3.)*.87;
 float f=travel-at;
 float phase=velocity.w+clock*(6.+velocity.w);
 vec3 head=normalize(velocity.xyz+vec3(.0001));
 vec3 outdir=normalize(cross(head,vec3(.0,1.,.001)));
 vec3 up=cross(outdir,head);
 vec3 p=position;
 p.z+=pow(max(.0,.31-p.x),2.)*.18*sin(phase+p.x*6.);
 vec3 pos=place.xyz+mat3(head,up,outdir)*p*place.w*.84;
 pos.y+=f*5.9;pos.z-=4.9;
 float alpha=(1.-smoothstep(.08,.56,abs(f)))*(1.-focus*.89);
 float shine=pow(max(.0,sin(phase*.35+pos.x)*.5+.5),9.);
 vec3 c=mix(vec3(.018,.055,.082),vec3(.062,.24,.33),smoothstep(2.,11.,-pos.z));
 c+=vec3(.38,.59,.65)*shine*max(0.,p.y*5.+.19);
 c*=mix(1.,.32,smoothstep(.65,2.,travel));
 shade=vec4(c,alpha*.33);
 local=position;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
 }`,
    fragmentShader: `
 varying vec4 shade;
 varying vec3 local;
 uniform float travel;
 uniform sampler2D atlas;
 void main(){
 vec2 px=vec2(903.-local.x*518.,922.+local.y*353.);
 vec3 pigment=texture2D(atlas,vec2(px.x,1280.-(1844.-px.y))/1280.).rgb;
 vec3 color=shade.rgb*.74+vec3(.29,.63,.84)*pigment*.39;
 float side=smoothstep(.0,.17,local.y);
 color*=1.22-.69*side;
 float eye=length(local.xy-vec2(.31,.041));
 color+=vec3(.1,.28,.36)*(1.-smoothstep(.006,.025,eye));
 float spots=1.-smoothstep(.01,.039,length(vec2(fract(local.x*9.)*.11-.055,local.y+.051)));
 color+=vec3(.07,.49,.66)*spots*smoothstep(.7,1.9,travel);
 gl_FragColor=vec4(pow(color,vec3(1.51)),shade.a);
 }`,
  })
  mat.forceSinglePass = true
  const school = new T.Mesh(g, mat)
  school.frustumCulled = false
  school.renderOrder = -2
  scene.add(school)
  return (t, pos, dt, focus) => {
    school.visible = pos < 5.3
    if (!school.visible) return
    uniforms.clock.value = t
    uniforms.travel.value = pos
    uniforms.focus.value = focus
    stream.array.set(new Float32Array(sim.memory.buffer, sim.flock(t, dt), stream.array.length))
    stream.needsUpdate = true
  }
}
