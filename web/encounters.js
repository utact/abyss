import { cluster } from './squid.js'
import * as T from './three.module.min.js'
import { loft, patch, skin } from './anatomy.js'
const { sin, cos, PI } = Math
const tau = 2 * PI
const straight = 'vec3 bend(vec3 p){return p;}'
const eyeSurface = `
 vec2 d=(vMapUv-.5)*2.;
 float r=length(d),angle=atan(d.y,d.x);
 float ripple=.39*sin(angle*39.+r*2.7)+.21*sin(angle*83.-r*7.3)+.17*sin(angle*125.+r*12.);
 float rays=.54+.23*sin(186.*angle+4.*ripple)+.17*sin(361.*angle-5.*ripple)+.1*sin(99.*angle+12.*r);
 float border=.662+.024*sin(.52*oceanTime)+.009*ripple;
 float pupil=smoothstep(border-.015,border+.009,r);
 vec3 iris=mix(vec3(.061,.032,.016),vec3(.77,.525,.202),rays);
 iris*=.57+.46*cos(16.*r+1.6*ripple);
 iris+=vec3(.28,.32,.35)*exp(-56.*abs(r-border-.04));
 iris*=1.-smoothstep(.82,.97,r);
 vec3 deep=vec3(.0013,.0034,.0058)+vec3(.012,.03,.044)*pow(r,3.);
 vec3 eye=mix(deep,iris,pupil);
 vec3 reflection=reflect(-normalize(vViewPosition),normal);
 vec2 q=reflection.xy+vec2(.21+.094*sin(oceanTime*.27),-.4+.054*sin(.34*oceanTime));
 float lamp=exp(-148.*dot(q,q))+.11*exp(-16.*dot(q,q));
 vec2 glint=q-vec2(.139,.036);
 lamp+=.8*exp(-510.*dot(glint,glint));
 float edge=1.-abs(dot(normal,normalize(vViewPosition)));
 float band=.044*exp(-24.*abs(reflection.y-.72+.07*sin(3.*reflection.x+oceanTime*.23)));
 eye*=mix(vec3(.61,.62,.63),vec3(.26,.23,.2),pupil);
 eye*=.69+.31*smoothstep(-.8,.2,-d.y);
 eye+=vec3(.035,.081,.097)*exp(-15.*dot(q+vec2(.08,.12),q+vec2(.08,.12)));
 eye+=vec3(.32,.54,.72)*(lamp+band+.16*pow(edge,2.));
 outgoingLight=eye;
`
const bronze = `
 float fleck=smoothstep(.056,.47,sampleColor.g);
 float facing=abs(dot(normal,normalize(vViewPosition)));
 float spec=pow(max(0.,dot(normal,normalize(vec3(-.26,.6,.78)))),38.);
 vec3 tint=mix(vec3(.19,.023,.014),vec3(.38,.084,.042),fleck);
 vec3 cellId=floor(localPos*218.);
 float pore=fract(sin(dot(cellId,vec3(39.1,11.3,63.64)))*3541.2);
 float wrinkle=.76+.032*sin(143.*localPos.x+sin(localPos.z*47.)*2.3)+.13*pore;
 vec2 freckles=localPos.xy*103.+.33*sin(83.*localPos.yz);
 vec2 seeds=floor(freckles);
 float jitter=fract(sin(dot(seeds,vec2(73.12,63.99)))*4935.);
 float spot=length(fract(freckles)-.5+.33*vec2(jitter-.5,sin(jitter*31.)));
 wrinkle*=.57+.43*smoothstep(.05,.14+jitter*.17,spot+fleck*.12);
 wrinkle*=.58+.42*smoothstep(-.4,.4,localPos.y);
 outgoingLight=(tint*.32+outgoingLight*vec3(.27,.21,.18))*wrinkle;
 outgoingLight+=vec3(.04,.069,.096)*pow(1.-facing,2.)+spec*vec3(.18,.14,.11);
`
const propel = `
 vec3 bend(vec3 p){
 float fin=smoothstep(1.14,1.82,p.x)*smoothstep(.13,.38,abs(p.y));
 p.z+=.135*fin*sin(3.77*p.x+2.8*oceanTime+p.y);
 p.yz*=1.+.036*smoothstep(.31,.82,p.x)*sin(oceanTime*1.89-3.32*p.x);
 p.z+=.13*smoothstep(.48,2.62,p.x)*sin(1.26*oceanTime-p.x);
 return p;
 }`
export function giant(p, { rare }) {
  const clock = { value: 0 }
  const skinMat = skin(rare, clock, propel, bronze, { roughness: 0.42 })
  const form = [
    [-0.68, 0.03, 0.032],
    [-0.59, 0.18, 0.187],
    [-0.41, 0.251, 0.276],
    [-0.23, 0.272, 0.287],
    [-0.076, 0.224, 0.229],
    [0.04, 0.197, 0.195],
    [0.189, 0.245, 0.221],
    [0.43, 0.278, 0.247],
    [0.88, 0.289, 0.249],
    [1.43, 0.234, 0.215],
    [1.9, 0.161, 0.142],
    [2.31, 0.077, 0.071],
    [2.57, 0.002, 0.002],
  ]
  loft(
    p,
    skinMat,
    form,
    ([x, h, w], c, s, u, v) => [x, h * c, w * s, 0.019 + 0.462 * u, 0.741 + 0.224 * c],
    240,
    144,
  )
  const eyes = []
  for (const side of [-1, 1]) {
    const rim = skin(
      rare,
      clock,
      straight,
      bronze +
        `
 float aperture=length(localPos.xy-vec2(-.32,.024));
 float ridges=sin(378.*aperture+sampleColor.r*7.+4.*sin(localPos.x*66.));
 outgoingLight*=.28+.36*smoothstep(.178,.224,aperture)+.094*ridges;
 `,
      { roughness: 0.32 },
    )
    loft(
      p,
      rim,
      [
        [0.154, 0.104],
        [0.187, 0.209],
        [0.23, 0.22],
        [0.293, 0.197],
        [0.33, 0.178],
        [0.335, 0.168],
        [0.328, 0.157],
        [0.297, 0.145],
      ],
      ([z, r], c, s, u, v) => {
        const a = v * tau
        const R = r * (1 + 0.024 * cos(3 * a) + 0.008 * sin(13 * a))
        return [
          -0.32 + R * c,
          0.024 + R * s,
          side * (z + 0.014 * cos(a)),
          0.24 + 0.19 * c,
          0.75 + 0.18 * s,
        ]
      },
      112,
      192,
    )
    const glass = skin(rare, clock, straight, eyeSurface, { roughness: 0.11 })
    const lens = new T.Group()
    p.add(lens)
    lens.position.set(-0.32, 0.024, 0.286 * side)
    loft(
      lens,
      glass,
      [[0], [1]],
      (_, c, s, u) => {
        const radius = sin(PI * u * 0.5)
        return [
          0.17 * radius * c,
          0.17 * radius * s,
          side * 0.121 * cos(PI * u * 0.5),
          0.5 + 0.5 * radius * c,
          0.5 - 0.5 * radius * s,
        ]
      },
      128,
      212,
    )
    eyes.push(lens)
    loft(
      p,
      skinMat,
      [
        [1.38, 0.088, 0.003],
        [1.62, 0.329, 0.037],
        [1.94, 0.46, 0.048],
        [2.19, 0.308, 0.028],
        [2.53, 0.015, 0.005],
      ],
      ([x, h, r], c, s, u) => {
        const y = (0.5 + 0.5 * c) * h
        return [x, side * y, r * s + 0.042 * sin(8 * y), 0.52 + 0.45 * u, 0.512 + 0.9 * y]
      },
      106,
      42,
    )
  }
  cluster(p, rare, clock, true)
  return (t) => {
    clock.value = t
    eyes.forEach((eye, i) => {
      eye.rotation.y = 0.097 * sin(0.67 * t + 0.19 * i) + 0.044 * sin(2.3 * t)
      eye.rotation.x = 0.068 * cos(t * 0.58)
    })
  }
}

export function crown(p, { rare }) {
  const clock = { value: 0 }
  const float = `
 vec3 bend(vec3 p){
 float r=length(p.xz);
 float q=sin(oceanTime*2.37-3.*r);
 p.xz*=1.+.066*q;
 p.y+=.108*r*q;
 return p;
 }`
  const signal = `
 float a=atan(localPos.z,localPos.x);
 float r=length(localPos.xz);
 float wave=cos(2.*a-oceanTime*5.1+r*3.);
 float pulse=pow(max(.0,.5+.5*wave),6.)*(.16+.84*smoothstep(-.65,.68,sin(oceanTime*1.26)));
 float veins=pow(abs(cos(a*11.)),16.);
 float rim=1.-abs(dot(normalize(vViewPosition),normal));
 outgoingLight=vec3(.22,.008,.014)*(.39+sampleColor.r*.76)*(.63+.37*veins);
 float canal=exp(-7.*abs(sin(11.*a+sin(8.*r)*.18)));
 float rings=exp(-141.*abs(r-.74))+.52*exp(-92.*abs(r-1.081));
 outgoingLight*=.32+.48*sampleColor.r+.17*normal.y;
 outgoingLight+=vec3(.193,.029,.019)*(canal+rings)*(.46+.42*sin(29.*r+a));
 outgoingLight+=vec3(.147,.05,.055)*rim+vec3(.077,.034,.018)*max(.0,normal.y);
 outgoingLight+=vec3(.12,.52,.91)*rings*pulse;
 outgoingLight+=vec3(.095,.81,1.)*pulse*(.38+1.56*veins)*smoothstep(.73,1.02,r);
 `
  const glass = skin(rare, clock, float, signal, { opacity: 0.84, roughness: 0.35 })
  loft(
    p,
    glass,
    [
      [0.56, 0.001],
      [0.52, 0.37],
      [0.39, 0.62],
      [0.18, 0.736],
      [0.12, 0.76],
      [0.14, 0.938],
      [0.054, 1.16],
      [-0.12, 1.27],
      [-0.195, 1.14],
      [-0.131, 0.78],
      [-0.24, 0.47],
      [-0.34, 0.001],
    ],
    ([y, r], c, s, u, v) => {
      const lobe = cos(tau * 22 * v) * Math.max(0, r - 0.7)
      const R = r + 0.083 * lobe
      return [R * c, y + 0.074 * lobe, R * s, 0.51 + 0.46 * u, 0.05 + 0.19 * (s + 1)]
    },
    146,
    282,
  )
  const trail = skin(
    rare,
    clock,
    `
 vec3 bend(vec3 p){
 float l=max(0.,-p.y-.1);
 float a=atan(p.z,p.x);
 p.y+=.108*sin(oceanTime*2.37-3.6);
 p.xz*=1.+.066*sin(oceanTime*2.37-3.6);
 p.x+=l*.27*sin(l*2.38+oceanTime*1.39+a);
 p.z+=l*.19*sin(l*4.14-oceanTime*.96+a);
 return p;
 }`,
    signal.replace('1.56*veins', '.36*veins'),
    { opacity: 0.58 },
  )
  for (let j = 0; j < 22; j++) {
    const a = (j * tau) / 22
    loft(
      p,
      trail,
      [[0], [1]],
      (_, c, s, u) => {
        const r = 1.15 + u * 0.26
        const w = 0.021 * (1 - u) + 0.002
        return [
          r * cos(a) + w * c,
          -0.12 - u * (j === 3 ? 3.71 : 0.48 + 0.42 * sin(137 * j) ** 2),
          r * sin(a) + w * s,
          0.24 + 0.17 * c,
          0.69 + 0.12 * u,
        ]
      },
      68,
      10,
    )
  }
  return (t) => (clock.value = t)
}
