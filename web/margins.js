import * as T from './three.module.min.js'

const { sin, cos, PI, abs } = Math
function randomSequence(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647
}

function fan(seed, scale) {
  const random = randomSequence(seed)
  const positions = [],
    normals = [],
    indices = [],
    tones = []
  function branch(base, angle, radius, length, depth) {
    let start = positions.length / 3
    let previous = base.clone()
    const bend = (random() - 0.5) * 0.48
    const twist = (random() - 0.5) * 0.7
    const limbs = []
    for (let i = 0; i <= 5; i++) {
      const u = i / 5
      const a = angle + u * bend + 0.073 * sin(i * 3.3 + depth)
      const side = radius * (1 - u * 0.74)
      if (i > 0) previous.add(new T.Vector3(sin(a), cos(a), twist).multiplyScalar(length / 5))
      for (let j = 0; j < 5; j++) {
        const q = (2 * PI * j) / 5
        const normal = new T.Vector3(cos(a) * cos(q), -sin(a) * cos(q), sin(q))
        const p = previous.clone().addScaledVector(normal, side)
        positions.push(p.x, p.y, p.z)
        normals.push(...normal.toArray())
        tones.push(0.32 + 0.4 * u + 0.046 * (5 - depth))
        if (i < 5) {
          const idx = start + 5 * i + j,
            next = start + 5 * i + ((j + 1) % 5)
          indices.push(idx, next, idx + 5, next, next + 5, idx + 5)
        }
      }
      if (depth > 0 && i >= 3)
        limbs.push([previous.clone(), a + (i === 5 ? 0 : (i === 3 ? -1 : 1) * (0.33 + 0.53 * random()))])
    }
    for (const [point, dir] of limbs)
      branch(point, dir, radius * 0.56, length * (0.54 + 0.23 * random()), depth - 1)
  }
  branch(new T.Vector3(), 0.42, 0.035, scale * 0.59, 5)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  geometry.setAttribute('tone', new T.Float32BufferAttribute(tones, 1))
  geometry.setIndex(indices)
  return geometry
}

function spur(seed) {
  const rand = randomSequence(seed)
  const mesh = new T.SphereGeometry(1, 72, 62)
  const a = mesh.attributes.position
  const tone = []
  const phase = rand() * 8
  for (let i = 0; i < a.count; i++) {
    let x = a.getX(i),
      y = a.getY(i),
      z = a.getZ(i)
    let height = 1
    for (let j = 0; j < 6; j++) {
      const k = 3.2 * 2 ** j
      height +=
        0.17 *
        2 ** (-0.87 * j) *
        sin(x * k + phase + y * 3) *
        cos(z * k + 0.6 * sin(k * y)) *
        cos(y * k * 0.77)
    }
    const r = (1.17 - y * 0.54) * height
    a.setXYZ(i, x * r + 0.16 * y, y * height, z * r)
    tone.push(0.44 + 0.25 * y + 0.21 * rand())
  }
  mesh.computeVertexNormals()
  mesh.setAttribute('tone', new T.Float32BufferAttribute(tone, 1))
  return mesh
}

export function margins(camera) {
  const near = new T.Scene()
  const rocks = [spur(921), spur(1823)]
  const corals = [fan(632, 1.16), fan(531, 0.87)]
  const clock = { value: 0 },
    level = { value: 1 },
    alpha = { value: 1 }
  function surface(organic, coverage) {
    return new T.ShaderMaterial({
      uniforms: { clock, level, alpha, coverage, organic: { value: organic ? 1 : 0 } },
      side: T.DoubleSide,
      vertexShader: `
 varying float vShade;
 varying float vRim;
 attribute float tone;
 uniform float clock,organic;
 void main(){
 vec3 p=position;
 p.x+=organic*.085*p.y*p.y*sin(clock*.71+p.y*1.3+modelMatrix[3].y);
 vec3 n=normalize(normalMatrix*normal);
 vShade=tone*max(.02,dot(n,normalize(vec3(.16,.86,-.35))));
 vRim=pow(1.-abs(n.z),3.);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
      fragmentShader: `
 varying float vShade,vRim;
 uniform float organic,level,alpha,coverage;
 void main(){
 vec3 c=mix(vec3(.012,.033,.047),vec3(.014,.06,.092),level);
 c+=mix(vec3(.015,.08,.106),vec3(.154,.065,.057),organic)*vShade;
 c+=vec3(.023,.068,.087)*vRim*level;
 gl_FragColor=vec4(c,alpha*coverage);
 }`,
    })
  }

  const ledges = [
    [0, -1, 0.949, -1.75, 3.35, 1.27, 1.03],
    [0.16, 1, 0.96, -1.61, 4.23, 1.04, 0.66],
    [1.38, -1, 1.06, -0.47, 3.93, 2.1, 0],
    [2.93, 1, 1.02, -0.45, 3.56, 1.69, 0],
    [4.67, -1, 1.11, 0.02, 4.82, 2.42, 0],
    [5.74, 1, 0.88, -1.37, 3.55, 1.17, 0.81],
    [6.35, -1, 1.07, -0.27, 3.87, 2.52, 0.74],
    [7.69, 1, 1.06, 0.06, 4.15, 1.95, 0],
    [8.46, -1, 1.07, -0.65, 4.6, 1.55, 0],
    [9.03, 1, 0.96, -1.67, 3.46, 1.14, 0],
  ].map(([station, side, edge, y, z, h, size], i) => {
    const base = new T.Group(),
      coverage = { value: 0 }
    const rock = surface(false, coverage),
      branch = surface(true, coverage)
    const cliff = new T.Mesh(rocks[i % 2], rock)
    cliff.scale.set(1.17, h, 0.58)
    cliff.rotation.z = -side * 0.33
    base.add(cliff)
    if (size) {
      for (let j = 0; j < 3; j++) {
        const frond = new T.Mesh(corals[(i + j) % 2], branch)
        frond.scale.set(-side * size * (0.49 + j * 0.19), size * (0.63 + 0.1 * j), size)
        frond.position.set(-side * (0.12 + 0.28 * j), 0.28 * h - 0.14 * j, 0.21 + 0.15 * j)
        frond.rotation.z = side * (0.21 * j - 0.04)
        base.add(frond)
      }
    }
    near.add(base)
    return { base, station, side, edge, y, z, coverage }
  })
  function update(t, pos, focus) {
    level.value = 1 - T.MathUtils.smoothstep(pos, 0.05, 2)
    alpha.value = 1 - focus
    clock.value = t
    let visible = false
    for (const { base, station, side, edge, y, z, coverage } of ledges) {
      const distance = pos - station
      coverage.value = 1 - T.MathUtils.smoothstep(abs(distance), 0.91, 1.38)
      base.visible = coverage.value > 0.0001
      if (!base.visible) continue
      const half = (10 - z) * 0.354 * camera.aspect
      const offset = camera.aspect < 1 ? 0.36 : 0
      base.position.set(side * (half * edge + 0.84 + offset), y + distance * 5.24, z)
      visible = true
    }
    return visible
  }
  return { near, update }
}
