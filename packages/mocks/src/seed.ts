// 이 파일은 로직이 거의 없는 "자료" 파일입니다. 도검 한 점이 객체 하나이고, 칸의 뜻은 catalog/build.ts의 CatalogEntry(시드 16점은 @snb/domain의 Sword)에 적혀 있습니다.
import { CATALOG_SWORDS } from './catalog';
import { SEED_TRANSLATIONS_EN } from './seed-en';

import type { Order, Sword } from '@snb/domain';

// 그림에 되풀이해 쓰는 색 이름표입니다. 색 코드를 이름으로 불러 목록이 읽기 쉬워집니다.
const BRASS = '#a8823a';
const GOLD = '#b48a3c';
const SILVER = '#9a9a96';
const IRON = '#3a3532';

/**
 * 가상 상품 데이터입니다. 제작 공방과 가격은 모두 지어낸 것입니다.
 * 전승은 널리 알려진 이야기를 짧게 옮긴 것이며, 역사적 사실과 전설을 구분해 적었습니다.
 */
const SWORDS_KO: Sword[] = [
  {
    id: 'sw-001',
    slug: 'ssangsudo',
    name: '쌍수도',
    nameOriginal: '雙手刀',
    nameEn: 'Ssangsudo',
    category: 'east',
    kind: 'great',
    origin: 'KR',
    era: '조선 후기 · 18세기',
    summary:
      '두 손으로 쥐는 조선의 긴 칼. 전체 여섯 자 다섯 치. 칼날 밑동을 감싼 구리 덧쇠와 붉은 끈을 촘촘히 감은 긴 손잡이.',
    description:
      '무예도보통지에 적힌 치수를 따라 재현했습니다. 칼날 다섯 자(밑동의 구리 덧쇠 한 자 포함), 자루 한 자 다섯 치로 모두 여섯 자 다섯 치, 무게 두 근 여덟 냥입니다. 한 자를 주척 약 20.8cm로 본 길이이며, 명나라 자로 보아 2m에 이른다는 의견도 있습니다. 홈 없는 외날이 끝으로 갈수록 완만하게 휘고, 날을 따라 물결 무늬가 흐릅니다. 칼날 밑동은 구리 덧쇠로 감싸 리벳으로 고정했고, 두툼한 민무늬 황동 원판 코등이와 원통형 황동 깃 뒤로 붉은 끈을 촘촘히 감은 긴 손잡이와 납작한 황동 끝마개가 이어집니다.',
    stories: [
      {
        when: '16세기 말',
        text: '임진왜란을 겪으며 긴 칼을 두 손으로 다루는 장도(長刀) 기법이 조선 군영에 들어옵니다.',
      },
      {
        when: '1790',
        text: '정조 때 편찬된 무예도보통지에 쌍수도 항목이 정리되어 치수와 자세, 동작이 그림과 함께 남습니다.',
      },
      { when: '오늘', text: '기록 속 치수에 맞춰 칼날을 다시 두드리고, 손잡이에 붉은 끈을 빈틈없이 감았습니다.' },
    ],
    specs: {
      bladeLength: 1040,
      totalLength: 1350,
      weight: 1500,
      material: '고탄소강, 구리 덧쇠, 황동 코등이·끝마개, 홍색 끈',
      edge: 'sharp',
    },
    price: 17_600_000,
    stock: 3,
    art: {
      blade: {
        length: 1040,
        width: 36,
        curve: 20,
        edge: 'single',
        tip: 'kissaki',
        hamon: true,
        sleeve: { length: 208, color: '#b8734f' },
      },
      guard: { type: 'plate', width: 96, color: '#d4af57', accent: '#a8823a' },
      grip: {
        // 자루 1척 5촌(312mm)에서 코등이와 끝마개 두께를 뺀 길이
        length: 270,
        color: '#5a1410',
        wrap: 'helix',
        wrapColor: '#b0231b',
        ferrule: { length: 24, color: '#d4af57' },
      },
      pommel: { type: 'cap', color: '#c9a24a' },
    },
  },
  {
    id: 'sw-002',
    slug: 'hwando',
    name: '환도',
    nameOriginal: '環刀',
    nameEn: 'Hwando',
    category: 'east',
    kind: 'curved',
    origin: 'KR',
    era: '조선 · 15~19세기',
    summary: '고리에 매달아 허리에 차던 조선 군사의 기본 칼.',
    description:
      '칼집에 단 고리로 허리띠에 매다는 데서 이름이 왔습니다. 짧고 가벼워 말 위에서도 뽑기 쉽습니다. 갈색 무명 끈을 촘촘히 감은 손잡이에 은빛 쇠 장식을 맞췄습니다.',
    stories: [
      { when: '15세기', text: '세종 때 환도의 길이와 규격을 정해 군사들이 같은 칼을 쓰게 합니다.' },
      { when: '19세기', text: '조선 후기까지 군사와 무관이 차는 기본 칼로 쓰입니다.' },
    ],
    specs: { bladeLength: 680, totalLength: 870, weight: 1050, material: '고탄소강, 철 장식, 무명 끈', edge: 'sharp' },
    price: 3_200_000,
    stock: 6,
    art: {
      blade: { length: 680, width: 32, curve: 14, edge: 'single', tip: 'kissaki' },
      collar: { color: SILVER },
      guard: { type: 'disc', width: 66, color: '#2f2b28', accent: SILVER },
      grip: { length: 150, color: '#5a3a28', wrap: 'cord', wrapColor: '#3a2418' },
      pommel: { type: 'cap', color: SILVER },
      tassel: '#34506e',
    },
  },
  {
    id: 'sw-003',
    slug: 'saingeom',
    name: '사인검',
    nameOriginal: '四寅劍',
    nameEn: 'Saingeom',
    category: 'east',
    kind: 'straight',
    origin: 'KR',
    era: '조선 · 왕실 의례검',
    summary: '호랑이 기운이 네 번 겹친 때에 벼린다는, 별자리를 새긴 양날 검.',
    description:
      '인년·인월·인일·인시, 호랑이(寅)가 네 번 겹치는 때에 벼렸다고 전하는 왕실의 벽사검입니다. 곧은 양날 칼날에 북두칠성과 스물여덟 별자리를 금빛으로 상감했습니다.',
    stories: [
      { when: '조선', text: '나쁜 기운을 물리친다는 뜻을 담아 왕실에서 만들어 신하에게 내리기도 했습니다.' },
      { when: '오늘', text: '칼날 양면에 별자리를 새기고 금선을 두드려 넣는 데만 두 달이 걸립니다.' },
    ],
    specs: {
      bladeLength: 640,
      totalLength: 830,
      weight: 980,
      material: '접쇠 강철, 금 상감, 흑칠 손잡이',
      edge: 'sharp',
    },
    price: 9_800_000,
    stock: 1,
    art: {
      blade: { length: 640, width: 30, curve: 0, edge: 'double', tip: 'spear', ridge: true, inscription: 'stars' },
      collar: { color: GOLD },
      guard: { type: 'disc', width: 58, color: '#2a2a2a', accent: GOLD },
      grip: { length: 140, color: '#1f1f1f', wrap: 'cord', wrapColor: '#2e2e2e' },
      pommel: { type: 'cap', color: GOLD },
      tassel: '#9b2a22',
    },
  },
  {
    id: 'sw-004',
    slug: 'uchigatana',
    name: '우치가타나',
    nameOriginal: '打刀',
    nameEn: 'Uchigatana',
    category: 'east',
    kind: 'curved',
    origin: 'JP',
    era: '무로마치 ~ 에도 시대',
    summary: '날을 위로 해 허리에 꽂아 차던 일본도. 남색 끈과 상어 가죽 손잡이.',
    description:
      '흰 상어 가죽 위에 남색 견사 끈을 감아 마름모 창을 냈습니다. 칼날에는 흙을 발라 담금질한 물결 무늬(하몬)가 날을 따라 흐릅니다. 교토의 가상 공방 「시라카베」에서 출고합니다.',
    stories: [
      { when: '15세기', text: '말 위에서 쓰던 긴 다치 대신, 걸어 다니며 빨리 뽑기 좋은 우치가타나가 퍼집니다.' },
      { when: '에도 시대', text: '무사가 길고 짧은 칼 두 자루를 함께 차는 다이쇼(大小)가 격식으로 굳어집니다.' },
    ],
    specs: {
      bladeLength: 710,
      totalLength: 1010,
      weight: 1150,
      material: '옥강(타마하가네), 상어 가죽, 견사 끈',
      edge: 'sharp',
    },
    price: 4_500_000,
    stock: 4,
    art: {
      blade: { length: 710, width: 31, curve: 18, edge: 'single', tip: 'kissaki', hamon: true },
      collar: { color: BRASS },
      guard: { type: 'disc', width: 78, color: '#2e2a27', accent: '#5c5248' },
      grip: { length: 250, color: '#ece5d3', wrap: 'diamond', wrapColor: '#1f2a44' },
      pommel: { type: 'cap', color: '#2e2a27' },
    },
  },
  {
    id: 'sw-005',
    slug: 'wakizashi',
    name: '와키자시',
    nameOriginal: '脇差',
    nameEn: 'Wakizashi',
    category: 'east',
    kind: 'curved',
    origin: 'JP',
    era: '에도 시대',
    summary: '긴 칼과 짝을 이루는 짧은 칼. 팥죽색 끈과 피 홈.',
    description:
      '실내에서도 몸에서 떼지 않던 짧은 칼입니다. 칼날 등 쪽에 피 홈(보히)을 파서 무게를 덜었고, 팥죽색 끈으로 손잡이를 감았습니다.',
    stories: [{ when: '에도 시대', text: '우치가타나와 짝을 이루어 무사의 신분을 나타냅니다.' }],
    specs: { bladeLength: 480, totalLength: 700, weight: 720, material: '옥강, 상어 가죽, 견사 끈', edge: 'sharp' },
    price: 2_400_000,
    stock: 5,
    art: {
      blade: { length: 480, width: 29, curve: 11, edge: 'single', tip: 'kissaki', hamon: true, fuller: true },
      collar: { color: GOLD },
      guard: { type: 'disc', width: 64, color: '#2e2a27', accent: GOLD },
      grip: { length: 170, color: '#ece5d3', wrap: 'diamond', wrapColor: '#5a1e1e' },
      pommel: { type: 'cap', color: '#2e2a27' },
    },
  },
  {
    id: 'sw-006',
    slug: 'miaodao',
    name: '묘도',
    nameOriginal: '苗刀',
    nameEn: 'Miaodao',
    category: 'east',
    kind: 'great',
    origin: 'CN',
    era: '명 ~ 청',
    summary: '어린 벼 싹처럼 가늘고 긴 중국의 두 손 칼.',
    description:
      '칼날이 가늘고 길어 벼의 싹(苗)을 닮았다는 이름입니다. 손잡이가 길어 두 손으로 크게 휘두릅니다. 쑤저우의 가상 공방에서 출고합니다.',
    stories: [
      {
        when: '명 말기',
        text: '척계광의 군대가 왜구의 긴 칼에 맞서려 긴 칼 기법을 정리한 것이 뿌리로 알려져 있습니다.',
      },
    ],
    specs: { bladeLength: 900, totalLength: 1280, weight: 1650, material: '스프링강, 황동 장식, 면 끈', edge: 'sharp' },
    price: 3_900_000,
    stock: 3,
    discount: { rate: 10, endsAt: '2027-12-31' },
    art: {
      blade: { length: 900, width: 30, curve: 16, edge: 'single', tip: 'kissaki', fuller: true },
      collar: { color: BRASS },
      guard: { type: 'disc', width: 70, color: IRON, accent: BRASS },
      grip: { length: 340, color: '#2a2420', wrap: 'cord', wrapColor: '#6b4a2b' },
      pommel: { type: 'cap', color: BRASS },
    },
  },
  {
    id: 'sw-007',
    slug: 'longquan-jian',
    name: '용천검',
    nameOriginal: '龍泉劍',
    nameEn: 'Longquan Jian',
    category: 'east',
    kind: 'straight',
    origin: 'CN',
    era: '춘추 시대부터 이어진 형식',
    summary: '곧은 양날과 붉은 검수. 칼을 만드는 고장 용천의 이름을 딴 검.',
    description:
      '가운데 능선이 곧게 선 양날 검입니다. 박쥐 날개 모양의 황동 코등이와 배 모양 끝장식을 달고, 손잡이 끝에 붉은 검수(劍穗)를 매었습니다.',
    stories: [{ when: '전승', text: '명검을 벼리던 우물물이 좋아 그 고장을 용천(龍泉)이라 불렀다고 전합니다.' }],
    specs: { bladeLength: 720, totalLength: 950, weight: 900, material: '고탄소강, 황동, 면 끈', edge: 'sharp' },
    price: 2_900_000,
    stock: 7,
    art: {
      blade: { length: 720, width: 34, curve: 0, edge: 'double', tip: 'spear', ridge: true },
      guard: { type: 'jian', width: 86, color: '#8d6a32', accent: '#c8a252' },
      grip: { length: 180, color: '#3b2a20', wrap: 'cord', wrapColor: '#262626' },
      pommel: { type: 'jian', color: '#8d6a32' },
      tassel: '#a3241c',
    },
  },
  {
    id: 'sw-008',
    slug: 'longsword',
    name: '롱소드',
    nameOriginal: 'Langes Schwert',
    nameEn: 'Longsword',
    category: 'west',
    kind: 'great',
    origin: 'DE',
    era: '14~16세기 유럽',
    summary: '한 손 반, 두 손으로도 쥐는 중세 유럽의 십자형 검.',
    description:
      '넓은 홈이 길게 파인 양날 칼날에 곧은 십자 코등이, 바퀴 모양 끝장식을 달았습니다. 손잡이는 가죽으로 감고 손가락 걸이 띠를 세 줄 두었습니다. 졸링겐의 가상 공방에서 출고합니다.',
    stories: [{ when: '15세기', text: '독일 검술 교본에 롱소드 기술이 그림과 함께 정리됩니다.' }],
    specs: { bladeLength: 950, totalLength: 1220, weight: 1450, material: '스프링강, 연철, 가죽', edge: 'sharp' },
    price: 2_700_000,
    stock: 8,
    art: {
      blade: { length: 950, width: 46, curve: 0, edge: 'double', tip: 'spear', fuller: true },
      guard: { type: 'cross', width: 240, color: '#6e6e6e', accent: '#555555' },
      grip: { length: 240, color: '#4a2f22', wrap: 'leather', wrapColor: '#3a2419' },
      pommel: { type: 'wheel', color: '#6e6e6e' },
    },
  },
  {
    id: 'sw-009',
    slug: 'viking-sword',
    name: '바이킹 소드',
    nameOriginal: 'Víkingasverð',
    nameEn: 'Viking Sword',
    category: 'west',
    kind: 'straight',
    origin: 'NO',
    era: '8~11세기 스칸디나비아',
    summary: '세 갈래 끝장식과 넓은 홈. 북유럽 전사의 한 손 검.',
    description:
      '칼끝이 둥글고 넓은 홈이 파인 한 손 검입니다. 세 갈래로 나뉜 끝장식과 짧은 코등이에 청동을 씌우고, 손잡이는 은빛 철사로 감았습니다.',
    stories: [{ when: '9세기', text: '라인강 유역에서 만든 좋은 칼날이 북유럽까지 거래되었습니다.' }],
    specs: { bladeLength: 780, totalLength: 930, weight: 1200, material: '패턴 용접 강철, 청동, 은선', edge: 'sharp' },
    price: 3_100_000,
    stock: 4,
    discount: { rate: 15 },
    art: {
      blade: { length: 780, width: 54, curve: 0, edge: 'double', tip: 'round', fuller: true },
      guard: { type: 'cross', width: 110, color: '#7a6a50', accent: GOLD },
      grip: { length: 100, color: '#3e2a1e', wrap: 'wire', wrapColor: '#a7a7a7' },
      pommel: { type: 'lobed', color: '#7a6a50' },
    },
  },
  {
    id: 'sw-010',
    slug: 'gladius',
    name: '글라디우스',
    nameOriginal: 'Gladius',
    nameEn: 'Gladius',
    category: 'west',
    kind: 'straight',
    origin: 'IT',
    era: '로마 공화정 ~ 제정',
    summary: '로마 군단병의 짧은 찌르기 검. 뼈 손잡이와 둥근 끝장식.',
    description:
      '짧고 넓은 칼날로 방패 사이를 찌르던 검입니다. 손가락 홈을 낸 뼈 손잡이, 나무 코등이, 둥근 끝장식을 맞췄습니다. 로마 근교의 가상 공방에서 출고합니다.',
    stories: [{ when: '기원전 3세기', text: '히스파니아에서 들여온 칼을 바탕으로 로마 군단의 표준 검이 됩니다.' }],
    specs: { bladeLength: 500, totalLength: 690, weight: 1000, material: '탄소강, 소뼈, 너도밤나무', edge: 'sharp' },
    price: 1_800_000,
    stock: 9,
    art: {
      blade: { length: 500, width: 54, curve: 0, edge: 'double', tip: 'spear', ridge: true },
      guard: { type: 'block', width: 80, color: '#c9b38a', accent: BRASS },
      grip: { length: 90, color: '#d9c9a3', wrap: 'ribbed', wrapColor: '#e6d9b8' },
      pommel: { type: 'ball', color: '#c9b38a' },
    },
  },
  {
    id: 'sw-011',
    slug: 'claymore',
    name: '클레이모어',
    nameOriginal: 'Claidheamh Mòr',
    nameEn: 'Claymore',
    category: 'west',
    kind: 'great',
    origin: 'GB',
    era: '15~17세기 스코틀랜드',
    summary: '고지대 전사의 큰 두 손 검. 앞으로 굽은 코등이.',
    description:
      '게일어로 "큰 칼"이라는 뜻입니다. 칼끝 쪽으로 기운 코등이와 바퀴 끝장식을 달았고, 긴 손잡이를 가죽으로 감았습니다.',
    stories: [{ when: '16세기', text: '스코틀랜드 고지대 전사들이 두 손으로 휘두르는 큰 검을 즐겨 썼습니다.' }],
    specs: { bladeLength: 1050, totalLength: 1400, weight: 2300, material: '스프링강, 연철, 가죽', edge: 'sharp' },
    price: 4_200_000,
    stock: 2,
    art: {
      blade: { length: 1050, width: 50, curve: 0, edge: 'double', tip: 'spear', ridge: true },
      guard: { type: 'quillon', width: 250, color: '#6a6a6a', accent: '#8a8a8a' },
      grip: { length: 300, color: '#3a2a20', wrap: 'leather', wrapColor: '#2a1d16' },
      pommel: { type: 'wheel', color: '#6a6a6a' },
    },
  },
  {
    id: 'sw-012',
    slug: 'excalibur',
    name: '엑스칼리버',
    nameOriginal: 'Caliburnus',
    nameEn: 'Excalibur',
    category: 'legend',
    kind: 'straight',
    origin: 'GB',
    era: '아서왕 전설',
    summary: '호수의 여인이 건넨 왕의 검. 푸른 보석과 금빛 새김.',
    description:
      '아서왕 전설 속 검을 상상해 만든 장식용 재현품입니다. 날은 세우지 않았습니다. 홈을 따라 금빛 문양을 새기고, 칼끝 쪽으로 말려 올라간 금빛 코등이와 푸른 보석 끝장식을 달았습니다.',
    stories: [
      {
        when: '전설',
        text: '바위에 꽂힌 검을 뽑은 소년이 왕이 되었다는 이야기와 호수에서 받았다는 이야기가 함께 전합니다.',
      },
      { when: '전설', text: '왕이 죽음을 앞두고 검을 호수에 돌려보내자 물속에서 손이 나와 받아 갔다고 합니다.' },
    ],
    specs: {
      bladeLength: 860,
      totalLength: 1140,
      weight: 1600,
      material: '스테인리스강(날 없음), 금도금 황동, 유리 보석',
      edge: 'blunt',
    },
    price: 12_000_000,
    stock: 2,
    art: {
      blade: { length: 860, width: 50, curve: 0, edge: 'double', tip: 'spear', fuller: true, inscription: 'runes' },
      guard: { type: 'quillon', width: 200, color: GOLD, accent: '#d9b65a' },
      grip: { length: 180, color: '#2f2a44', wrap: 'wire', wrapColor: '#c9a24a' },
      pommel: { type: 'gem', color: GOLD, gem: '#2f5d9a' },
    },
  },
  {
    id: 'sw-013',
    slug: 'durendal',
    name: '뒤랑달',
    nameOriginal: 'Durendal',
    nameEn: 'Durendal',
    category: 'legend',
    kind: 'straight',
    origin: 'FR',
    era: '롤랑의 노래',
    summary: '바위에 내려쳐도 부러지지 않았다는 롤랑의 검.',
    description:
      '롤랑의 노래 속 검을 상상해 만든 장식용 재현품입니다. 날은 세우지 않았습니다. 금빛 십자 코등이에 붉은 보석 끝장식을 달았습니다.',
    stories: [
      {
        when: '전설',
        text: '롤랑이 적에게 넘기지 않으려 바위에 내려쳤으나 칼은 부러지지 않고 바위가 갈라졌다고 합니다.',
      },
    ],
    specs: {
      bladeLength: 880,
      totalLength: 1120,
      weight: 1550,
      material: '스테인리스강(날 없음), 금도금 황동, 유리 보석',
      edge: 'blunt',
    },
    price: 11_000_000,
    stock: 2,
    art: {
      blade: { length: 880, width: 48, curve: 0, edge: 'double', tip: 'spear', fuller: true },
      guard: { type: 'cross', width: 190, color: GOLD, accent: '#d9b65a' },
      grip: { length: 170, color: '#5a1e1e', wrap: 'wire', wrapColor: '#c9a24a' },
      pommel: { type: 'gem', color: GOLD, gem: '#8f1f2a' },
    },
  },
  {
    id: 'sw-014',
    slug: 'gram',
    name: '그람',
    nameOriginal: 'Gramr',
    nameEn: 'Gram',
    category: 'legend',
    kind: 'straight',
    origin: 'US',
    era: '볼숭가 사가',
    summary: '부러진 조각을 다시 벼려 용을 벤 시구르드의 검.',
    description:
      '북유럽 영웅 전설 속 검을 상상해 만든 장식용 재현품입니다. 날은 세우지 않았습니다. 미국의 가상 공방에서 출고하며, 홈을 따라 룬 같은 문양을 새겼습니다.',
    stories: [
      {
        when: '전설',
        text: '오딘이 나무에 꽂아 둔 검을 시그문드만 뽑았고, 훗날 부러진 조각을 아들 시구르드가 다시 벼렸습니다.',
      },
      { when: '전설', text: '시구르드는 이 검으로 용 파프니르를 베었다고 전합니다.' },
    ],
    specs: {
      bladeLength: 900,
      totalLength: 1080,
      weight: 1500,
      material: '패턴 용접 강철(날 없음), 청동, 금선',
      edge: 'blunt',
    },
    price: 9_500_000,
    stock: 3,
    art: {
      blade: { length: 900, width: 52, curve: 0, edge: 'double', tip: 'round', fuller: true, inscription: 'runes' },
      guard: { type: 'cross', width: 120, color: '#7a7a7a', accent: GOLD },
      grip: { length: 110, color: '#2a1f18', wrap: 'wire', wrapColor: '#c9a24a' },
      pommel: { type: 'lobed', color: GOLD },
    },
  },
  {
    id: 'sw-015',
    slug: 'harpe',
    name: '하르페',
    nameOriginal: 'ἅρπη',
    nameEn: 'Harpe',
    category: 'legend',
    kind: 'exotic',
    origin: 'GR',
    era: '그리스 신화',
    summary: '페르세우스가 메두사를 벤 낫 모양 칼.',
    description:
      '그리스 신화 속 낫 모양 칼을 상상해 만든 장식용 재현품입니다. 날은 세우지 않았습니다. 곧은 칼날 옆으로 갈고리가 솟아 있습니다.',
    stories: [{ when: '신화', text: '헤르메스에게서 받은 이 칼로 페르세우스가 메두사의 목을 베었다고 전합니다.' }],
    specs: { bladeLength: 560, totalLength: 760, weight: 1100, material: '청동 합금(날 없음), 가죽', edge: 'blunt' },
    price: 5_600_000,
    stock: 2,
    art: {
      blade: { length: 560, width: 40, curve: 0, edge: 'double', tip: 'sickle', ridge: true },
      guard: { type: 'block', width: 70, color: '#8a6a3a', accent: '#b48a3c' },
      grip: { length: 120, color: '#5a3a20', wrap: 'leather', wrapColor: '#3f2814' },
      pommel: { type: 'ball', color: '#8a6a3a' },
    },
  },
  {
    id: 'sw-016',
    slug: 'kusanagi',
    name: '쿠사나기노츠루기',
    nameOriginal: '草薙剣',
    nameEn: 'Kusanagi-no-Tsurugi',
    category: 'legend',
    kind: 'straight',
    origin: 'JP',
    era: '일본 신화',
    summary: '여덟 머리 뱀의 꼬리에서 나왔다는, 풀을 베는 검.',
    description:
      '일본 신화 속 검을 상상해 만든 장식용 재현품입니다. 날은 세우지 않았습니다. 고대 직검의 모습을 따라 곧은 양날에 둥근 고리 끝장식을 달았습니다.',
    stories: [
      { when: '신화', text: '스사노오가 여덟 머리 큰 뱀을 베었을 때 꼬리에서 이 검이 나왔다고 합니다.' },
      { when: '신화', text: '야마토타케루가 들불에 갇혔을 때 이 검으로 풀을 베어 살아났다는 데서 이름이 왔습니다.' },
    ],
    specs: { bladeLength: 820, totalLength: 1040, weight: 1250, material: '철(날 없음), 금동 장식', edge: 'blunt' },
    price: 14_000_000,
    stock: 1,
    art: {
      blade: { length: 820, width: 38, curve: 0, edge: 'double', tip: 'spear', ridge: true },
      guard: { type: 'block', width: 56, color: '#6f5a2e', accent: GOLD },
      grip: { length: 150, color: '#3a2a1a', wrap: 'cord', wrapColor: '#2a1d12' },
      pommel: { type: 'ring', color: GOLD },
    },
  },
];

/**
 * 시드 내용(그림·설명·번역·도검 목록)이 바뀔 때마다 올립니다.
 * 브라우저에 저장된 Mock 데이터가 이 값보다 낮으면 db.ts의 migrateSeed가 새 시드에 맞춥니다.
 */
export const SEED_VERSION = 21;

// 처음 16점에는 영어 번역(seed-en.ts)을 id로 찾아 붙이고, 그 뒤에 카탈로그 도검을 잇습니다.
/** 영어 번역을 붙인 시드 도검 */
export const SEED_SWORDS: Sword[] = [
  ...SWORDS_KO.map((sword) => {
    const en = SEED_TRANSLATIONS_EN[sword.id];
    return en ? { ...sword, translations: { en } } : sword;
  }),
  ...CATALOG_SWORDS,
  // 처음부터 들어 있는 주문 두 건입니다. 어드민 주문 목록·대시보드가 비어 보이지 않게 합니다.
];

export const SEED_ORDERS: Order[] = [
  {
    id: 'SNB-20261028-0001',
    createdAt: '2026-10-28T09:12:00.000Z',
    status: 'delivered',
    destination: 'KR',
    customer: {
      name: '김가상',
      email: 'buyer1@example.com',
      phone: '010-0000-0001',
      postalCode: '03000',
      address: '서울특별시 종로구 가상로 1',
    },
    lines: [{ swordId: 'sw-004', name: '우치가타나', origin: 'JP', unitPrice: 4_500_000, quantity: 1 }],
    paymentMethod: 'card',
    permitConfirmed: true,
    amounts: { goods: 4_500_000, shipping: 85_000, duty: 366_800, vat: 495_180, total: 5_446_980 },
  },
  {
    id: 'SNB-20261103-0002',
    createdAt: '2026-11-03T14:40:00.000Z',
    status: 'permit-review',
    destination: 'US',
    customer: {
      name: 'Alex Sample',
      email: 'buyer2@example.com',
      phone: '+1-555-0100',
      postalCode: '10001',
      address: '1 Example Ave, New York',
    },
    lines: [{ swordId: 'sw-001', name: '쌍수도', origin: 'KR', unitPrice: 6_800_000, quantity: 1 }],
    paymentMethod: 'card',
    permitConfirmed: true,
    amounts: { goods: 6_800_000, shipping: 85_000, duty: 272_000, vat: 0, total: 7_157_000 },
  },
];
