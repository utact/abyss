import { diveAt } from './voyage.js'
const mb = 'https://www.mbari.org/animal/'
export default [
  [
    '고래상어',
    'Rhincodon typus',
    '넓고 납작한 머리 앞쪽에 입이 있다. 등과 옆구리의 흰 점들은 개체마다 무늬가 다르다.',
    'https://dlnr.hawaii.gov/sharks/sharks/whale-shark/',
  ],
  [
    '붉은배빗해파리',
    'Lampocteis cruentiventer',
    '몸을 따라 흐르는 무지갯빛은 작은 섬모들이 빛을 분산시키면서 생긴다. 붉은 위장은 먹이가 내는 빛을 가린다.',
    mb + 'bloody-belly-comb-jelly/',
  ],
  [
    '흡혈오징어',
    'Vampyroteuthis infernalis',
    '산소가 희박한 물속에서 긴 실 같은 촉수로 가라앉는 유기물 조각을 모은다.',
    mb + 'vampire-squid/',
  ],
  [
    '심해용치어',
    'Stomiidae',
    '가늘고 긴 몸에 발광기가 줄지어 있다. 일부 종은 턱 아래 빛나는 수염으로 먹이를 유인한다.',
    mb + 'dragonfish/',
  ],
  [
    '거대유령해파리',
    'Stygiomedusa gigantea',
    '커다란 갓 아래로 네 가닥의 넓은 구완이 늘어진다. 길이가 10m에 이르기도 한다.',
    mb + 'giant-phantom-jelly/',
  ],
  [
    '덤보문어',
    'Grimpoteuthis',
    '귀처럼 보이는 한 쌍의 지느러미를 움직이고 팔 사이의 막을 오므려 헤엄친다.',
    'https://ocean.si.edu/ocean-life/invertebrates/grimpoteuthis-dumbo-octopus',
  ],
  [
    '왕관해삼',
    'Peniagone',
    '진흙이 덮인 심해 평원에서 해저에 쌓인 유기물 조각을 먹는다.',
    mb + 'crowned-sea-cucumber/',
  ],
  [
    '붉은 히드라해파리',
    'Crossota sp.',
    '작은 붉은 해파리가 가느다란 촉수를 펼쳐 물속에 머문다. 마리아나 해구에서 수심 9,066m까지 관찰된 기록이 있다.',
    'https://doi.org/10.1093/plankt/fbaa062',
  ],
  [
    '초심해 꼼치',
    'Pseudoliparis sp.',
    '일본 남쪽 이즈·오가사와라 해구의 수심 8,336m에서 이 속의 어린 물고기가 촬영됐다.',
    'https://www.uwa.edu.au/news/Article/2023/April/Scientists-break-new-record-after-finding-worlds-deepest-fish',
  ],
  [
    '해구 단각류',
    'Amphipoda',
    '깊은 해구에도 작은 갑각류가 산다. 해저에 가라앉은 동물의 사체는 이들에게 귀한 먹이다.',
    'https://www.whoi.edu/ocean-elevator/index.html',
  ],
]

export const extra = [
  [
    '대왕쥐가오리',
    'Mobula birostris',
    '넓은 삼각형 가슴지느러미를 날개처럼 움직인다. 입 양쪽에는 뿔처럼 말린 지느러미가 있다.',
    'https://www.fisheries.noaa.gov/species/giant-manta-ray',
  ],
  [
    '심해오징어',
    'Bathyteuthis berryi',
    '몬터레이만에서 알이 붙은 얇은 막을 팔로 감싸고 헤엄치는 암컷이 관찰됐다.',
    mb + 'deep-sea-squid/',
  ],
  [
    '검은아귀',
    'Melanocetus johnsonii',
    '머리에서 뻗은 가느다란 줄 끝에 빛나는 미끼가 달려 있다. 그 빛을 따라 다가오는 먹이를 낚아챈다.',
    'https://www.mbari.org/news/amazing-black-sea-devil-anglerfish-observed-in-monterey-bay/',
  ],
  [
    '풍선장어',
    'Eurypharynx pelecanoides',
    '가느다란 꼬리에 비해 머리와 턱이 유난히 크다. 아래턱의 주머니가 크게 늘어나 먹이를 감싼다.',
    'https://australian.museum/learn/animals/fishes/pelican-eel-eurypharynx-pelecanoides/',
  ],
  [
    '긴팔오징어',
    'Magnapinna sp.',
    '넓은 지느러미 아래로 팔 여덟 개와 촉완 두 개가 뻗는다. 팔꿈치처럼 꺾인 곳에서 긴 실 같은 부분이 늘어진다.',
    'https://oceanexplorer.noaa.gov/expedition-feature/okeanos-ex2107-features-bigfin-squid/',
  ],
  [
    '대왕오징어',
    'Architeuthis dux',
    '커다란 눈으로 희미한 빛을 포착한다. 팔 여덟 개 사이에서 더 길게 뻗어 나오는 두 개는 먹이를 붙잡는 촉완이다.',
    'https://ocean.si.edu/ocean-life/invertebrates/giant-squid',
  ],
  [
    '왕관해파리',
    'Atolla',
    '어둠 속에서 붉은 몸은 거의 검게 보인다. 위협을 받으면 갓을 따라 푸른빛이 회전하듯 번진다.',
    mb + 'deep-sea-crown-jelly/',
  ],
]
export const stops = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0.5, 1.5, 3.5, 2.5, 5.5, diveAt(33.25), 4.5]
export const captions = [
  '흰 점의 배열은 개체마다 다르다.',
  '섬모가 빛을 흩어 무지갯빛을 낸다.',
  '가는 실로 가라앉는 먹이를 모은다.',
  '몸 옆을 따라 발광기가 줄지어 있다.',
  '갓 아래 네 가닥의 팔은 10m까지 자란다.',
  '귀처럼 보이는 두 지느러미로 헤엄친다.',
  '해저에 쌓인 유기물을 주워 먹는다.',
  '가느다란 촉수를 펼치고 물속에 머문다.',
  '이 무리의 어린 개체가 8,336m에서 촬영됐다.',
  '해저에 가라앉은 사체가 귀한 먹이다.',
  '입 양쪽에 뿔처럼 말린 지느러미가 있다.',
  '팔로 알을 감싸고 헤엄치는 암컷이 있다.',
  '머리 위 빛나는 미끼로 먹이를 유인한다.',
  '아래턱이 주머니처럼 부풀어 오른다.',
  '팔꿈치처럼 꺾인 팔 끝에 긴 실이 늘어진다.',
  '거대한 눈이 희미한 빛을 포착한다.',
  '위협을 받으면 푸른빛이 갓을 따라 돈다.',
]
