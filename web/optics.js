import * as T from './three.module.min.js'
export function optics(renderer) {
  const settings = { depthBuffer: true, samples: 2 }
  const frame = new T.WebGLRenderTarget(1, 1, settings)
  frame.depthTexture = new T.DepthTexture(1, 1)
  frame.texture.colorSpace = T.SRGBColorSpace
  const bloom = new T.WebGLRenderTarget(1, 1, {
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: T.LinearMipMapLinearFilter,
  })
  const front = new T.WebGLRenderTarget(1, 1, { depthBuffer: true })
  const screen = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const geometry = new T.PlaneGeometry(2, 2)
  const uniforms = {
    rangeMap: { value: frame.depthTexture },
    focalDepth: { value: 10 },
    inputMap: { value: frame.texture },
    foreground: { value: front.texture },
    halo: { value: bloom.texture },
    pixel: { value: new T.Vector2() },
    strength: { value: 0 },
    time: { value: 0 },
  }
  function pass(fragment) {
    return new T.Mesh(
      geometry,
      new T.ShaderMaterial({
        uniforms,
        depthWrite: false,
        depthTest: false,
        vertexShader: `varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
        fragmentShader:
          `varying vec2 v;
 uniform float focalDepth;
 uniform sampler2D rangeMap;
 uniform sampler2D inputMap,halo,foreground;
 uniform vec2 pixel;
 uniform float time,strength;
 ` + fragment,
      }),
    )
  }
  const extract = pass(`
 void main(){
 vec3 c=vec3(0.);
 for(int i=0;i<4;i++){
 vec2 off=vec2(float(i%2)-.5,float(i/2)-.5);
 vec3 x=texture2D(inputMap,v+pixel*off*2.).rgb;
 float l=max(max(x.r,x.g),x.b);
 c+=x*smoothstep(.18,.88,l)*.25;
 }
 gl_FragColor=vec4(c,1.);}`)
  const composite = pass(`
 vec3 scatter(float lod){
 vec2 r=exp2(lod)*pixel*3.6;
 vec3 sum=textureLod(halo,v,lod).rgb*2.;
 for(int i=0;i<8;i++){
 float a=float(i)*.78539816+.392699;
 sum+=textureLod(halo,v+r*vec2(cos(a),sin(a)),lod).rgb;
 }
 return sum*.1;
 }
 float blurRadius(float depth){
 float inverseDistance=mix(10.,1./90.,depth);
 float delta=abs(inverseDistance-1./focalDepth);
 return smoothstep(.034,.143,delta*min(1.,.09*focalDepth))*(1.-smoothstep(.9996,1.,depth));
 }
 void main(){
 vec3 c=texture2D(inputMap,v).rgb;
 float depth=texture2D(rangeMap,v).r;
 float radius=blurRadius(depth);
 vec2 stepSize=.0029*pixel/pixel.y;
 vec3 disk=c*1.5;
 float weight=1.5;
 for(int k=0;k<12;k++){
 float a=float(k)*2.39996323;
 float distance=sqrt((float(k)+.47)/12.);
 vec2 uv=v+vec2(cos(a),sin(a))*distance*stepSize;
 float other=texture2D(rangeMap,uv).r;
 float source=blurRadius(other);
 float behind=smoothstep(-.00015,.00015,other-depth);
 float influence=mix(source,radius,behind);
 float w=smoothstep(distance-.19,distance+.16,influence);
 disk+=texture2D(inputMap,uv).rgb*w;
 weight+=w;
 }
 c=disk/weight;
 vec3 blur=scatter(.72)*.32+scatter(1.66)*.3+scatter(2.66)*.23+scatter(3.74)*.15;
 c+=(1.-c)*blur*mix(.29,.86,strength);
 vec2 q=2.*v-1.;
 vec4 edge=vec4(0.);
 vec2 edgeRadius=vec2(1.)/vec2(textureSize(foreground,0));
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
 vec4 mask=texture2D(foreground,v+vec2(float(i),float(j))*edgeRadius*.94);
 edge+=vec4(pow(mask.rgb,vec3(2.2))*mask.a,mask.a)/9.;
 }
 c=c*(1.-edge.a)+edge.rgb;
 c*=1.-.19*pow(dot(q,q)*.62,2.);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`)
  const size = new T.Vector2()
  return (scene, camera, pos, t, near, sample) => {
    renderer.getDrawingBufferSize(size)
    if (frame.width !== size.x || frame.height !== size.y) {
      frame.setSize(size.x, size.y)
      front.setSize(Math.ceil(size.x * 0.34), Math.ceil(size.y * 0.34))
      bloom.setSize(Math.ceil(size.x / 4), Math.ceil(size.y / 4))
      uniforms.pixel.value.set(1 / size.x, 1 / size.y)
    }
    uniforms.strength.value = T.MathUtils.smoothstep(pos, 0, 1.9)
    uniforms.focalDepth.value = camera.userData.focalDepth
    uniforms.time.value = t
    renderer.setClearColor(0, 0)
    renderer.setRenderTarget(front)
    renderer.render(near, camera)
    renderer.setRenderTarget(frame)
    renderer.render(scene, camera)
    renderer.setRenderTarget(bloom)
    renderer.render(extract, screen)
    if (sample) {
      composite.material.transparent = true
      composite.material.blending = T.AdditiveBlending
      renderer.autoClear = sample.first
    }
    renderer.setRenderTarget(sample?.target ?? null)
    renderer.render(composite, screen)
    renderer.autoClear = true
  }
}
