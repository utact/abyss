import { resource } from './resources.js'
import * as T from './three.module.min.js'
export async function water(scene, sim) {
  const loader = new T.TextureLoader()
  const [reef, hadal] = await Promise.all(
    ['assets/reef.jpg', 'assets/hadal.jpg'].map((url) => loader.loadAsync(resource(url))),
  )
  const u = {
    t: { value: 0 },
    aspect: { value: 1 },
    light: { value: 1 },
    travel: { value: 0 },
    look: { value: new T.Vector2() },
    reef: { value: reef },
    hadal: { value: hadal },
  }
  const bg = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: u,
      depthTest: false,
      depthWrite: false,
      vertexShader: `varying vec2 v;
 void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}`,
      fragmentShader: `
 varying vec2 v;
 uniform float t,aspect,light,travel;
 uniform vec2 look;
 uniform sampler2D reef,hadal;
 float hash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*.1031);
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 float fb(vec2 p){
 float a=0.,w=.5;
 for(int j=0;j<5;j++){a+=w*n(p);p=mat2(1.74,1.07,-1.07,1.74)*p+7.;w*=.51;}return a;}
 void main(){
 vec2 q=vec2((v.x-.5)*aspect,v.y);
 float y=v.y,x=q.x;
 float dist=length(vec2(x*.84-.04,1.07-y));
 float sun=exp(-dist*1.8);
 float angle=(x-.04)/(1.32-y);
 float k=t*.056;
 float shaft=fb(vec2(angle*7.4,k))*.71+fb(vec2(angle*29.,k*.64))*.29;
 float rays=pow(shaft,3.)*sun;
 vec2 cover=min(vec2(1.),vec2(aspect/1.777,1.777/aspect));
 vec2 uv=vec2(.52,.49)+(v-.5)*cover*.855+look*.009;
 vec2 top=uv+vec2(.002*sin(t*.13),.073-.228*travel);
 vec3 underwater=vec3(.012,.065,.155)+sun*vec3(.01,.32,.42);
 vec3 sea=texture2D(reef,top).rgb;
 sea*=vec3(.58,1.01,.89);
 sea=mix(sea,underwater,.2+.42*smoothstep(.19,.52,abs(v.x-.5)));
 sea=mix(sea,vec3(.008,.095,.164),.66*(1.-smoothstep(.02,.64,v.y)));
 sea=mix(underwater,sea,smoothstep(.0,.21,top.y)*(1.-smoothstep(.09,1.29,travel)));
 sea+=vec3(.4,.86,.91)*rays*.43;
 sea*=.74+.39*shaft;
 float surfaceLight=fb(vec2(x*7.+k*2.,(y-.97)*48.-k)+3.*vec2(shaft,k));
 sea+=(surfaceLight-.45)*smoothstep(.74,1.,y)*vec3(.27,.52,.57)*(1.-smoothstep(.0,.55,travel));
 sea+=vec3(.33,.65,.71)*pow(max(0.,surfaceLight-.24),2.)*sun;
 float wall=smoothstep(4.15,7.9,travel);
 vec2 deepUV=.5+(uv-.5)*vec2(1.,.6)+vec2(.006*sin(.12*t),.13-.053*(travel-4.));
 vec3 canyon=texture2D(hadal,deepUV).rgb;
 vec3 fog=vec3(.039,.255,.328)*exp(-length(vec2(x-.23*sin(travel*1.56),y-.66))*2.8);
 float night=smoothstep(1.04,2.9,travel);
 float flow=fb(vec2(q.x*1.3+.008*t,q.y*1.65-.49*travel));
 fog*=.63+.92*flow;
 vec3 deep=vec3(.004,.018,.033)+fog*(.45+shaft*.36)+canyon*wall*.66;
 deep+=vec3(.008,.066,.084)*smoothstep(.42,.77,shaft)*sun*(1.-night);
 vec3 col=mix(deep,sea,sqrt(light));
 col*=mix(.69,1.,smoothstep(.01,.48,y));
 col*=1.-.44*smoothstep(.82,1.,y)*smoothstep(.12,.47,abs(v.x-.5));
 col*=1.-.48*dot(v-.5,v-.5);
 col+=(hash(gl_FragCoord.xy)-.5)*.017;
 gl_FragColor=vec4(pow(max(col,vec3(0.)),vec3(2.22)),1.);}`,
    }),
  )
  bg.frustumCulled = false
  bg.renderOrder = -10
  scene.add(bg)
  const geo = new T.BufferGeometry()
  const attr = new T.BufferAttribute(new Float32Array(4800), 4)
  geo.setAttribute('position', new T.BufferAttribute(new Float32Array(3600), 3))
  geo.setAttribute('particle', attr)
  const dust = new T.Points(
    geo,
    new T.ShaderMaterial({
      uniforms: u,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
      vertexShader: `attribute vec4 particle; varying float alpha; uniform vec2 look; varying float blur;
 void main(){
 vec2 q=particle.xy*2.-1.-look*.12*particle.z;
 gl_Position=vec4(q,0.,1.);
 blur=smoothstep(.85,1.,particle.z);
 gl_PointSize=1.45+particle.z*particle.z*4.+blur*8.;
 alpha=particle.w*(.021+.087*particle.z)*(1.-.87*blur);
 }`,
      fragmentShader: `varying float alpha,blur; void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(.6,.92,1.,alpha*(1.-smoothstep(.0,.5,r)));}`,
    }),
  )
  dust.frustumCulled = false
  dust.renderOrder = 10
  scene.add(dust)
  return (time, pos, aspect, mx, my) => {
    u.t.value = time
    u.travel.value = pos
    u.aspect.value = aspect
    u.light.value = sim.daylight(sim.depth(pos))
    u.look.value.set(mx, -my)
    geo.setDrawRange(0, Math.round(255 + 150 * Math.min(1, pos)))
    attr.array.set(new Float32Array(sim.memory.buffer, sim.current(time, pos), 4800))
    attr.needsUpdate = true
  }
}
