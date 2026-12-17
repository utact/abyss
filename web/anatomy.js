import * as T from './three.module.min.js'

export function profile(rows) {
  const last = rows.length - 1
  return (u) => {
    const x = T.MathUtils.clamp(u, 0, 1) * last
    const k = Math.min(last - 1, Math.floor(x))
    const f = x - k,
      a = rows[Math.max(0, k - 1)],
      b = rows[k],
      c = rows[k + 1],
      d = rows[Math.min(last, k + 2)]
    return b.map((v, j) => {
      const delta = c[j] - v
      const before = v - a[j],
        after = d[j] - c[j]
      const m = before * delta > 0 ? (2 * before * delta) / (before + delta) : 0
      const n = after * delta > 0 ? (2 * after * delta) / (after + delta) : 0
      return v + f * (m + f * (3 * delta - 2 * m - n + f * (m + n - 2 * delta)))
    })
  }
}

export function loft(parent, material, rows, section, n = 144, m = 64) {
  const geo = new T.PlaneGeometry(1, 1, n, m)
  const { position, uv } = geo.attributes
  const get = profile(rows)
  if (material.userData.cylinder) {
    const latitude = new Float32Array(position.count)
    for (let j = 0; j <= m; j++)
      latitude.fill(Math.sin((j / m) * Math.PI * 2), j * (n + 1), (j + 1) * (n + 1))
    geo.setAttribute('latitude', new T.BufferAttribute(latitude, 1))
  }
  for (let i = 0; i <= n; i++) {
    const values = get(i / n)
    for (let j = 0; j <= m; j++) {
      const a = (j / m) * Math.PI * 2
      const [x, y, z, s, t] = section(values, Math.cos(a), Math.sin(a), i / n, j / m)
      const k = i + j * (n + 1)
      position.setXYZ(k, x, y, z)
      uv.setXY(k, s, 1 - t)
    }
  }
  geo.computeVertexNormals()
  const normal = geo.attributes.normal
  const v = new T.Vector3(),
    w = new T.Vector3()
  for (let i = 0; i <= n; i++) {
    const k = i + m * (n + 1)
    v.fromBufferAttribute(normal, i).add(w.fromBufferAttribute(normal, k)).normalize()
    normal.setXYZ(i, v.x, v.y, v.z)
    normal.setXYZ(k, v.x, v.y, v.z)
  }
  const mesh = new T.Mesh(geo, material)
  mesh.frustumCulled = false
  parent.add(mesh)
  return mesh
}

export function skin(texture, clock, rig, shade = '', params = {}) {
  const m = new T.MeshStandardMaterial({
    side: T.DoubleSide,
    roughness: 0.64,
    map: texture,
    ...params,
  })
  m.onBeforeCompile = (shader) => {
    shader.uniforms.oceanTime = clock
    shader.vertexShader =
      'uniform float oceanTime; varying vec3 localPos;\n' + rig + '\n' + shader.vertexShader
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <beginnormal_vertex>',
        `
 #include <beginnormal_vertex>
 vec3 basis=abs(normal.y)<.96?vec3(0.,1.,0.):vec3(0.,0.,1.);
 vec3 axisU=normalize(cross(basis,normal));
 vec3 axisV=cross(normal,axisU);
 vec3 origin=bend(position);
 vec3 tangentU=bend(position+.002*axisU)-origin;
 vec3 tangentV=bend(position+.002*axisV)-origin;
 objectNormal=normalize(cross(tangentU,tangentV));
 `,
      )
      .replace(
        '#include <begin_vertex>',
        `
 vec3 transformed=origin;
 localPos=origin;`,
      )
    shader.fragmentShader = 'uniform float oceanTime; varying vec3 localPos;\n' + shader.fragmentShader
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <map_fragment>',
        `
 vec4 sampleColor=texture2D(map,vMapUv);
 diffuseColor.rgb*=sampleColor.rgb;
 `,
      )
      .replace('#include <opaque_fragment>', shade + '\n#include <opaque_fragment>')
  }
  m.customProgramCacheKey = () => rig + shade
  return m
}

export async function photo(url) {
  const texture = await new T.TextureLoader().loadAsync(url)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

export function patch(parent, mat, n, m, fn) {
  const geo = new T.PlaneGeometry(1, 1, n, m)
  const { position, uv } = geo.attributes
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      const [x, y, z, s, t] = fn(i / n, j / m)
      const k = i + j * (n + 1)
      position.setXYZ(k, x, y, z)
      uv.setXY(k, s, 1 - t)
    }
  geo.computeVertexNormals()
  const mesh = new T.Mesh(geo, mat)
  mesh.frustumCulled = false
  parent.add(mesh)
  return mesh
}

// Keep tooth roots inside the jaw as its cross section narrows.
export function socket(rows, x, side, sign) {
  const curve = profile(rows)
  let a = 0,
    b = 1
  for (let i = 0; i < 20; i++) {
    const u = (a + b) * 0.5
    if (curve(u)[0] < x) a = u
    else b = u
  }
  const [, top, bottom, r] = curve((a + b) * 0.5)
  return [x, (top + bottom + sign * 0.56 * (bottom - top)) / 2, side * r * 0.52]
}

// Rest coordinates keep the dorsal pattern fixed as the body bends.
export function cylindrical(material) {
  const compile = material.onBeforeCompile
  material.onBeforeCompile = function (shader, renderer) {
    compile.call(this, shader, renderer)
    shader.vertexShader =
      'attribute float latitude;varying vec3 hull;\n' +
      shader.vertexShader.replace(
        'localPos=origin;',
        'localPos=origin;hull=vec3(position.x,latitude,position.z);',
      )
    shader.fragmentShader = 'varying vec3 hull;\n' + shader.fragmentShader
  }
  material.userData.cylinder = true
  return material
}
