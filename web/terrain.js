import { resource } from './resources.js'
import * as T from './three.module.min.js'
const { cos, sin } = Math
function settlement(base, a, silt) {
  let seed = 8217
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const dummy = new T.Object3D(),
    color = new T.Color()
  const basalt = silt.clone()
  basalt.repeat.set(2, 1)
  const basaltMaterial = new T.MeshStandardMaterial({
    map: basalt,
    bumpMap: basalt,
    bumpScale: 0.13,
    roughness: 0.91,
    transparent: true,
  })
  basaltMaterial.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
 diffuseColor.a*=1.-smoothstep(13.,22.,length(vViewPosition));
 #include <opaque_fragment>`,
    )
  }
  const rocks = new T.InstancedMesh(new T.IcosahedronGeometry(1, 6), basaltMaterial, 240)
  const rock = rocks.geometry.attributes.position
  for (let i = 0; i < rock.count; i++) {
    const x = rock.getX(i),
      y = rock.getY(i),
      z = rock.getZ(i)
    const r = 0.91 + 0.11 * sin(x * 5 + y * 3) * cos(z * 6) + 0.054 * sin(z * 13 + y * 4) * cos(x * 8)
    rock.setXYZ(i, r * x, r * y, r * z)
  }
  const normals = rock.clone()
  for (let i = 0; i < rock.count; i++) {
    const x = rock.getX(i),
      y = rock.getY(i),
      z = rock.getZ(i)
    const norm = Math.hypot(x, y, z)
    normals.setXYZ(i, x / norm, y / norm, z / norm)
  }
  rocks.geometry.setAttribute('normal', normals)
  rocks.renderOrder = -3
  base.add(rocks)
  for (let i = 0; i < rocks.count; i++) {
    const k = Math.floor(rnd() * a.count)
    let x = a.getX(k),
      y = a.getY(k),
      z = a.getZ(k)
    const size =
      (0.052 + Math.pow(rnd(), 3) * 0.89) * (0.15 + T.MathUtils.smoothstep(Math.abs(x), 1.9, 6.3))
    dummy.position.set(x, y - 0.29 * size, z)
    dummy.rotation.set(0.3 * rnd(), rnd() * 6.28, 0.35 * rnd())
    dummy.scale.set(size * (1 + rnd()), size * (0.39 + rnd() * 0.68), size)
    dummy.updateMatrix()
    rocks.setMatrixAt(i, dummy.matrix)
    rocks.setColorAt(i, color.set(0x435057).multiplyScalar(0.26 + rnd() * 0.53))
  }
}

export async function terrain(scene, sim) {
  const silt = await new T.TextureLoader().loadAsync(resource('assets/silt.jpg'))
  silt.wrapS = silt.wrapT = T.MirroredRepeatWrapping
  silt.repeat.set(4.9, 3.92)
  silt.anisotropy = 4
  const light = new T.PointLight(0x98e9ff, 0, 12, 1.8)
  scene.add(light)
  const shadow = { value: new T.Vector2() }

  const g = new T.PlaneGeometry(1, 1, 144, 96)
  const a = g.attributes.position
  a.array.set(new Float32Array(sim.memory.buffer, sim.seabed(9), a.array.length))
  g.setIndex(Array.from(g.index.array).reverse())
  g.computeVertexNormals()
  const colors = new Float32Array(a.array.length)
  const color = new T.Color()
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i),
      z = a.getZ(i)
    const strength = 0.095 + 0.56 * Math.exp(-(x * x + z * z) * 0.063)
    color.set(0x7a8388).multiplyScalar(strength * 0.38)
    color.toArray(colors, i * 3)
  }
  g.setAttribute('color', new T.BufferAttribute(colors, 3))
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 1,
    transparent: true,
    side: T.DoubleSide,
    map: silt,
    bumpMap: silt,
    bumpScale: 0.088,
  })
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.subject = shadow
    shader.vertexShader =
      'varying vec2 ground;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n ground=position.xz;',
      )
    shader.fragmentShader =
      'varying vec2 ground;uniform vec2 subject;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
 vec2 foot=(ground-subject)*vec2(.74,1.45);
 float grains=texture2D(map,ground*.49).r;
 outgoingLight*=.64+grains*.87;
 outgoingLight*=1.-.68*exp(-dot(foot,foot));
 diffuseColor.a*=smoothstep(-14.,-2.,ground.y);
 #include <opaque_fragment>`,
      )
  }
  const m = new T.Mesh(g, mat)
  m.renderOrder = -4
  scene.add(m)
  settlement(m, a, silt)
  return (pos, t, subject) => {
    const distance = sim.clearance(pos)
    m.position.y = -distance
    light.intensity = 2.25 * Math.min(1, 2.27 / distance)
    light.position.set(1.9 * Math.sin(t * 0.36), -0.24, 1.65)
    shadow.value.set(subject.x + 0.18, subject.z)
  }
}
