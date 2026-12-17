import { loft, skin, cylindrical } from './anatomy.js'

const motion = `

 vec3 bend(vec3 p){
 float s=clamp((p.x+2.9)/5.8,0.,1.);
 float phase=oceanTime*1.43-5.2*s;
 float amp=.064+.72*s*s*s;
 float z=amp*sin(phase);
 float slope=(2.16*s*s*sin(phase)-5.2*amp*cos(phase))/5.8;
 float c=inversesqrt(1.+slope*slope);
 float x=p.x-.23*pow(s,5.)*(.63+.37*cos(phase)*cos(phase));
 return vec3(x-p.z*c*slope,p.y+.02*sin(phase),z+p.z*c);
 }`
const sheen = `
 vec2 wave=localPos.xz*3.9+localPos.y*.79;
 float slow=oceanTime*.46;
 for(int i=1;i<=4;i++){
 float f=float(i);
 wave+=.63/f*vec2(sin(wave.y*f*1.58+slow),cos(wave.x*f*1.72+slow*.78));
 }
 float pattern=pow(1.-abs(sin(wave.x+wave.y)),4.)+.7*pow(1.-abs(cos(wave.y-wave.x)),5.);
 float slope=smoothstep(-.22,.57,normal.y);
 float edge=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);
 vec3 pigment=sampleColor.rgb*vec3(.67,.95,1.04);
 vec2 grain=vec2(vMapUv.x*1800.,vMapUv.y*900.);
 vec2 cell=floor(grain);
 float pore=fract(sin(dot(cell,vec2(19.783,42.149)))*3794.);
 pigment*=.92+.14*pore;
 pigment+=.02*vec3(.53,.77,.85)*smoothstep(.84,.98,pore);
 outgoingLight=mix(pigment,outgoingLight,.45)*(.83+.68*slope*pattern);
 outgoingLight+=vec3(.006,.062,.104)*edge+vec3(.001,.012,.022);
 `
const body = [
  [18, 433, 451, 2],
  [31, 416, 472, 58],
  [68, 396, 503, 118],
  [122, 378, 536, 156],
  [192, 355, 556, 184],
  [292, 333, 581, 192],
  [410, 312, 594, 187],
  [540, 304, 594, 179],
  [674, 303, 585, 158],
  [820, 309, 572, 127],
  [973, 329, 556, 98],
  [1130, 350, 532, 68],
  [1270, 371, 506, 49],
  [1380, 391, 489, 34],
  [1467, 404, 473, 26],
  [1541, 415, 464, 16],
  [1583, 437, 439, 1],
]
const tail = [
  [
    [436, 1452, 1609, 24],
    [396, 1492, 1621, 19],
    [330, 1549, 1643, 16],
    [249, 1629, 1680, 13],
    [175, 1707, 1728, 7],
    [144, 1748, 1750, 0.4],
  ],
  [
    [436, 1452, 1609, 24],
    [476, 1483, 1613, 21],
    [547, 1543, 1628, 17],
    [614, 1601, 1645, 10],
    [659, 1650, 1660, 6],
    [671, 1663, 1666, 0.4],
  ],
]
const pectoral = [
  [499, 401, 518, 144, 28],
  [527, 420, 604, 187, 27],
  [562, 467, 651, 246, 24],
  [594, 497, 646, 311, 18],
  [640, 536, 660, 389, 12],
  [692, 610, 699, 468, 8],
  [737, 690, 746, 533, 4],
  [752, 742, 756, 573, 0.5],
]
function vertex(x, y, z, s = x, t = y) {
  return [(x - 848) / 301, (446 - y) / 301, z / 301, s / 1774, t / 887]
}
export function whale(p, texture) {
  const time = { value: 0 }
  const mat = skin(texture, time, motion, sheen)
  const coat = cylindrical(
    skin(
      texture,
      time,
      motion,
      sheen +
        `
 float dorsal=smoothstep(.48,.91,-hull.y);
 float ventral=smoothstep(.34,.7,hull.y);
 vec2 uv=hull.xz*14.8;
 uv.y+=.08*sin(uv.x*.48);
 vec2 tile=floor(uv);
 vec2 delta=fract(uv)-.5;
 float n=fract(sin(dot(tile,vec2(26.39,78.172)))*1837.71);
 float spot=length(delta+.155*vec2(sin(n*18.),cos(n*35.)));
 float mask=1.-smoothstep(.105+.046*n,.178+.046*n,spot);
 float bars=.017*exp(-16.*abs(sin(hull.x*16.66+hull.z*.37)));
 float sparkle=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.);
 vec3 back=(vec3(.023,.059,.084)+bars+mask*vec3(.219,.27,.28))*(.85+.62*pattern);
 vec3 stomach=vec3(.162,.218,.238)*(.92+.025*cos(21.*hull.x+sin(16.*hull.z))+.066*pore+.16*pattern);
 float sideLight=.66+.34*max(.0,dot(normal,normalize(vec3(-.47,.58,.68))));
 outgoingLight=mix(outgoingLight,back*sideLight+dorsal*.036*sparkle,dorsal);
 outgoingLight=mix(outgoingLight,stomach*sideLight+.022*sparkle,ventral);
 `,
    ),
  )
  loft(
    p,
    coat,
    body,
    ([x, top, base, r], c, s) => {
      const y = (base + top + (base - top) * s) * 0.5
      const ridges = 0.032 * Math.pow(Math.max(0, Math.cos(22 * s)), 6) * Math.sin((Math.PI * x) / 1584)
      const z = r * c * (1 + ridges)
      return vertex(x, y, z, x, y + (446 - y) * 0.047)
    },
    240,
    128,
  )
  function vertical(rows) {
    loft(
      p,
      mat,
      rows,
      ([y, l, r, w], c, s) => {
        const x = (r + l + (r - l) * c) * 0.5
        return vertex(x, y, w * s, x - 0.038 * c * (r - l), y)
      },
      80,
      44,
    )
  }
  for (const rows of tail) vertical(rows)
  vertical([
    [358, 782, 1104, 24],
    [321, 824, 1097, 29],
    [301, 875, 1084, 28],
    [259, 935, 1073, 23],
    [212, 991, 1063, 15],
    [193, 1035, 1049, 2],
  ])
  vertical([
    [408, 1217, 1361, 9],
    [367, 1255, 1346, 11],
    [342, 1300, 1335, 7],
    [335, 1323, 1325, 0.1],
  ])
  vertical([
    [494, 1247, 1383, 9],
    [509, 1290, 1362, 9],
    [526, 1332, 1346, 3],
  ])
  for (const sign of [-1, 1]) {
    loft(
      p,
      mat,
      pectoral,
      ([y, l, r, z, w], c, s) => {
        const x = (l + r + (r - l) * c) * 0.5
        return vertex(x, y + w * s, z * sign, x - 0.036 * c * (r - l), y)
      },
      96,
      56,
    )
    loft(
      p,
      mat,
      [
        [506, 946, 1106, 38, 11],
        [549, 1032, 1131, 87, 10],
        [568, 1097, 1110, 146, 0.5],
      ],
      ([y, l, r, z, w], c, s) => {
        const x = (l + r + (r - l) * c) * 0.5
        return vertex(x, y + w * s, z * sign, x, y - 9)
      },
      38,
      32,
    )
  }
  return (t) => {
    time.value = t
  }
}
