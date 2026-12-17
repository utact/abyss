import * as T from '../web/three.module.min.js'
import { start } from '../web/main.js'

function capture(renderer, frame) {
  const glass = new T.WebGLRenderTarget(innerWidth, innerHeight, {
    type: T.HalfFloatType,
    depthBuffer: false,
  })
  const camera2 = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: { plate: { value: glass.texture }, amount: { value: 1 }, fade: { value: 1 } },
      vertexShader: 'varying vec2 p;void main(){p=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 p;uniform sampler2D plate;uniform float amount,fade;
 void main(){
 vec3 x=texture2D(plate,p).rgb/amount;
 x=(x-.015)*1.013+.015;
 x=max(vec3(0.),x)*fade;
 gl_FragColor=vec4(x,1.);
 #include <colorspace_fragment>
 }`,
    }),
  )
  return (time, fps, count) => {
    const ease = T.MathUtils.smoothstep
    const dark = ease(time, 0, 1.8) * (1 - ease(time, 177.5, 180))
    const scale = 0.052 + 0.037 * ease(time, 8, 18)
    for (let k = 0; k < count; k++) {
      const u = (k + 0.5) / count
      const angle = 2.39996323 * k
      const radius = scale * Math.sqrt((((7 * k) % count) + 0.5) / count)
      const lensX = radius * Math.cos(angle),
        lensY = radius * Math.sin(angle)
      const step = (k === 0 ? 0.5 : 0) / fps + 0.5 / count / fps
      frame(time + ((u - 0.5) * 0.5) / fps, {
        step,
        target: glass,
        first: k === 0,
        offset(cam) {
          // Move the lens without shifting the plane of focus.
          const px = innerHeight / (2 * Math.tan((cam.fov * Math.PI) / 360) * cam.userData.focalDepth)
          const tinyX = ((k * 0.754877666) % 1) - 0.5,
            tinyY = ((k * 0.569840296) % 1) - 0.5
          cam.position.x += lensX
          cam.position.y += lensY
          cam.setViewOffset(
            innerWidth,
            innerHeight,
            -lensX * px + tinyX,
            lensY * px + tinyY,
            innerWidth,
            innerHeight,
          )
        },
      })
    }
    renderer.setRenderTarget(null)
    quad.material.uniforms.amount.value = count
    quad.material.uniforms.fade.value = dark
    renderer.render(quad, camera2)
  }
}
window.exposure = await start(capture)
