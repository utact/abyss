import * as T from './three.module.min.js'
const { sin, cos, PI } = Math
const tau = 2 * PI

// Loop subdivision on a closed cage. Each edge owns one midpoint, even at an arm fork.
function refine(points, faces) {
  const count = points.length
  const edges = new Map()
  const near = Array.from({ length: count }, () => [])
  const fine = new Array(count),
    triangles = []
  function midpoint(i, j, k) {
    const key = Math.min(i, j) * count + Math.max(i, j)
    const other = edges.get(key)
    if (other) {
      const { id, opposite } = other
      fine[id] = points[i].map(
        (x, m) => (3 * (x + points[j][m]) + points[k][m] + points[opposite][m]) / 8,
      )
      return id
    }
    const id = fine.length
    fine.push(null)
    edges.set(key, { id, opposite: k })
    near[i].push(j)
    near[j].push(i)
    return id
  }
  for (const [a, b, c] of faces) {
    const u = midpoint(a, b, c),
      v = midpoint(b, c, a),
      w = midpoint(c, a, b)
    triangles.push([a, u, w], [b, v, u], [c, w, v], [u, v, w])
  }
  for (let i = 0; i < count; i++) {
    const n = near[i].length
    const weight = (0.625 - (0.375 + 0.25 * cos(tau / n)) ** 2) / n
    fine[i] = points[i].map((x, k) => x + weight * near[i].reduce((s, j) => s + points[j][k] - x, 0))
  }
  return [fine, triangles]
}

export function webbing(parent, mat, rows, form, vampire, axis, base) {
  const points = [],
    faces = [],
    tips = []
  const add = (p) => points.push(p.length === 5 ? [...p, 0, 0, 0] : p) - 1
  const ring = (n, fn) => Array.from({ length: n }, (_, i) => add(fn(i, (tau * i) / n)))
  function join(a, b, skip = () => false) {
    for (let i = 0; i < a.length; i++) {
      if (skip(i)) continue
      const j = (i + 1) % a.length
      faces.push([a[i], b[i], b[j]], [a[i], b[j], a[j]])
    }
  }
  function cap(ids, p, reverse = false) {
    const id = add(p)
    ids.forEach((v, i) => {
      const u = ids[(i + 1) % ids.length]
      faces.push(reverse ? [id, v, u] : [v, id, u])
    })
  }
  const N = 80
  const end = rows.at(-1)[0]
  let last
  for (const row of rows) {
    const strip = ring(N, (i, a) => {
      const [x, y, z, u, v] = form(row, cos(a), sin(a), 0, a / tau)
      const web = T.MathUtils.smoothstep(row[0], base, end)
      const side = 1 - 0.32 * web
      return [
        x,
        y,
        z,
        (axis + (u * 1536 - axis) * side) / 1536,
        v - 0.151 * T.MathUtils.smoothstep(v, 0.46, 0.77),
      ]
    })
    if (last) join(last, strip)
    else cap(strip, points[strip[0]].slice(), true)
    last = strip
  }
  const inner = ring(N, (i, a) => {
    const [x, y, z, u, v] = points[last[i]]
    const arm = 0.5 - 0.5 * cos(a * 8)
    const thickness = 0.037 + (vampire ? 0.108 : 0.149) * arm ** 2
    return [x - thickness * cos(a), y + 0.016, z - thickness * sin(a), u, v]
  })
  // Four outer and four inner edges plus two web edges form each ten-sided socket.
  join(last, inner, (i) => i % 10 >= 3 && i % 10 < 7)
  let under = inner
  for (const q of [0.78, 0.48, 0.16]) {
    const line = ring(N, (i) => {
      const [x, y, z, u, v] = points[inner[i]]
      return [
        x * q,
        y * q + 0.16 * (1 - q),
        z * q,
        (axis / 1536) * (1 - q) + u * q,
        v * q + (base / 1024) * (1 - q),
      ]
    })
    join(under, line)
    under = line
  }
  cap(under, [0, 0.16, 0, axis / 1536, base / 1024])
  for (let j = 0; j < 8; j++) {
    const k = j * 10 + 5,
      a = (tau * k) / N
    let edge = [...last.slice(k - 2, k + 3), ...inner.slice(k - 2, k + 3).reverse()]
    const root = points[last[k]].map((v, i) => (v + points[inner[k]][i]) * 0.5)
    const length = (vampire ? 0.65 : 0.49) * (0.94 + 0.17 * sin(2.61 * j))
    const curl = 0.055 + 0.23 * (0.5 + 0.5 * cos(3.63 * j))
    const direction = sin(j * 2.41 + 0.29)
    const hook = 0.09 + 0.26 * (0.5 + 0.5 * sin(j * 3.56 + 0.84))
    const radius = Math.hypot(root[0], root[2])
    function path(u) {
      const q = radius + 0.064 * sin(PI * u) - curl * u * u
      const theta = a + 0.165 * u * direction + 0.056 * u * sin(4.21 * u + j)
      return new T.Vector3(q * cos(theta), root[1] - length * (u - hook * u ** 5), q * sin(theta))
    }
    for (const u of [0.084, 0.18, 0.29, 0.39, 0.5, 0.61, 0.72, 0.82, 0.9, 0.96, 0.989]) {
      const centre = path(u),
        t = path(u + 0.002)
          .sub(path(u - 0.002))
          .normalize()
      const side = new T.Vector3(-sin(a), 0, cos(a))
      const out = side.clone().cross(t).normalize()
      const tangent = t.clone().cross(out).normalize()
      const r = (vampire ? 0.101 : 0.131) * (1 - u) ** 0.81 + 0.002
      const loop = ring(10, (i, b) => {
        const angle = b - tau * 0.2
        const p = centre
          .clone()
          .addScaledVector(out, r * cos(angle))
          .addScaledVector(tangent, r * sin(angle))
        return [
          p.x,
          p.y,
          p.z,
          root[3] + (0.018 * sin(angle) + 0.043 * u) * sin(u * PI),
          root[4] + 0.046 * u - 0.105 * u * u,
          u,
          cos(angle),
          sin(angle),
        ]
      })
      join(edge, loop)
      edge = loop
    }
    const tip = path(1)
    cap(edge, [...tip.toArray(), root[3], root[4] - 0.059, 1, 0, 0])
    tips.push(tip)
  }
  const first = refine(points, faces)
  const [smooth, tri] = refine(...first)
  const g = new T.BufferGeometry()
  const arm = new Float32Array(smooth.length * 3)
  const coords = new Float32Array(smooth.length * 3),
    uv = new Float32Array(smooth.length * 2)
  smooth.forEach(([x, y, z, s, t, q, c, h], i) => {
    arm.set([q, c, h], i * 3)
    coords.set([x, y, z], i * 3)
    uv.set([s, 1 - t], i * 2)
  })
  g.setAttribute('position', new T.BufferAttribute(coords, 3))
  g.setAttribute('arm', new T.BufferAttribute(arm, 3))
  g.setAttribute('uv', new T.BufferAttribute(uv, 2))
  g.setIndex(tri.flat())
  g.computeVertexNormals()
  const mesh = new T.Mesh(g, mat)
  mesh.frustumCulled = false
  parent.add(mesh)
  return tips
}
