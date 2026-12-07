// 이 파일은 로직이 거의 없는 "자료" 파일입니다. 도검 한 점이 객체 하나이고, 칸의 뜻은 catalog/build.ts의 CatalogEntry(시드 16점은 @snb/domain의 Sword)에 적혀 있습니다.
import { EMERALD, GOLD, GOLD_LIGHT, legend, SILVER } from './legend-kit';

import type { CatalogEntry } from './build';

// 재현품 설명 끝에 붙이는 문구입니다(한국어·영어).
const REPLICA_KO = '공방에서 새로 만든 재현품입니다.';
const REPLICA_EN = 'A new workshop replica.';

/**
 * 1.16.0(시드 버전 20)에 더한 역사 도검과 신화·전설의 검. 칠지도(백제)와, 운철·전설 금속과 이어지는 투탕카멘의 운철 단검,
 * 일본 황실 소장 고가라스마루, 러시아 민담의 크라데네츠, 페르시아 이야기의 에메랄드 검입니다.
 */
export const HISTORY_V20_ENTRIES: CatalogEntry[] = [
  {
    slug: 'chiljido',
    name: ['칠지도', '七支刀', 'Seven-Branched Sword'],
    category: 'east',
    kind: 'exotic',
    origin: 'KR',
    era: ['백제 · 4세기(369년 명문)', 'Baekje · 4th century (inscribed 369)'],
    summary: [
      '칼몸 양옆으로 가지 여섯이 엇갈려 뻗은 백제의 쇠칼.',
      'A Baekje iron sword with six branches staggered along both sides of the blade.',
    ],
    description: [
      `일본 나라현 이소노카미 신궁에 전하는 칠지도(전체 74.8cm)를 본떴습니다. 곧은 칼몸 양옆으로 가지 셋씩을 엇갈려 뻗게 하고, 칼몸 가운데에 금으로 상감한 명문 자리를 금빛 획으로 표시했습니다(글자는 옮기지 않은 장식 획). 실전용이 아닌 의례용 칼이라 날을 세우지 않았습니다. ${REPLICA_KO}`,
      `Modelled on the Seven-Branched Sword (74.8 cm overall) kept at Isonokami Shrine in Nara, Japan. Three branches stagger along each side of the straight blade, and gold strokes mark where the gold-inlaid inscription runs down its centre (decorative strokes, not the actual characters). A ceremonial sword rather than a weapon, so it is left unsharpened. ${REPLICA_EN}`,
    ],
    material: ['단조 철(날 없음), 금 상감 무늬', 'Forged iron (unsharpened), gold-inlay pattern'],
    stories: [
      [
        '369년',
        '369',
        '칼몸 앞면 명문은 "태화 4년(369년)"에 백 번 단련한 쇠로 칠지도를 만들었다고 적고, 뒷면은 백제 왕세자가 왜왕을 위해 만들어 후세에 전하게 했다고 적습니다.',
        'The front inscription says the sword was made of hundred-times-refined iron in the 4th year of Taihe (369); the back says the crown prince of Baekje had it made for the king of Wa, to be handed down to later generations.',
      ],
      [
        '8세기',
        '8th century',
        '「일본서기」는 백제가 사신 구저 편에 칠지도(七枝刀)와 칠자경을 보냈다고 적어, 칼과 기록이 함께 남은 드문 예가 되었습니다.',
        'The Nihon Shoki records that Baekje sent a "seven-branched sword" and a seven-child mirror by the envoy Kutei, a rare case of an object surviving alongside its record.',
      ],
      [
        '1874년',
        '1874',
        '이소노카미 신궁의 대궁사 간 마사토모가 녹을 벗겨 금상감 명문 61자를 처음 읽어 냈습니다. 일본의 국보로 지정되어 있고, 명문의 읽기를 두고 한일 학계의 논쟁이 이어집니다.',
        'Kan Masatomo, chief priest of Isonokami Shrine, cleaned away the rust and first read the 61 gold-inlaid characters. It is a National Treasure of Japan, and Korean and Japanese scholars still debate the reading of its inscription.',
      ],
    ],
    specs: [650, 748, 900],
    edge: 'blunt',
    price: 6_800_000,
    stock: 2,
    art: {
      blade: {
        length: 650,
        width: 26,
        curve: 0,
        edge: 'double',
        tip: 'spear',
        ridge: true,
        branches: 3,
        inscription: 'inlay',
        color: '#6b625a',
      },
      guard: { type: 'none', width: 28, color: '#4a423b' },
      grip: { length: 98, color: '#4a423b', wrap: 'plain' },
      pommel: { type: 'none', color: '#4a423b' },
    },
  },
  {
    slug: 'tutankhamun-meteoric-dagger',
    name: ['투탕카멘의 운철 단검', 'Tutankhamun’s Meteoric Iron Dagger', 'Tutankhamun’s Meteoric Iron Dagger'],
    category: 'middle',
    kind: 'dagger',
    origin: 'EG',
    era: ['이집트 신왕국 · 기원전 14세기', 'New Kingdom Egypt · 14th century BC'],
    summary: ['하늘에서 떨어진 쇠로 만든 파라오의 단검.', 'The pharaoh’s dagger made of iron that fell from the sky.'],
    description: [
      `1925년 투탕카멘의 미라 허벅지 쪽 붕대 속에서 나온 쇠 단검(전체 34.2cm)을 본떴습니다. 운철의 격자 무늬가 드러나는 칼날에 금 알갱이로 꾸민 금 손잡이와 수정 끝장식을 달았습니다. 진열용으로 날을 세우지 않았습니다. ${REPLICA_KO}`,
      `Modelled on the iron dagger (34.2 cm overall) found in 1925 among the wrappings at the thigh of Tutankhamun’s mummy. A blade showing the meteoric lattice is fitted with a granulated gold hilt and a rock-crystal pommel. Left unsharpened for display. ${REPLICA_EN}`,
    ],
    material: [
      '운철 무늬를 드러낸 니켈강(날 없음), 금도금 황동, 수정',
      'Nickel steel etched with a meteoric pattern (unsharpened), gilt brass, rock crystal',
    ],
    stories: [
      [
        '기원전 14세기',
        '14th century BC',
        '쇠를 녹여 뽑는 기술이 아직 퍼지기 전이라, 이 단검은 금보다 귀한 "하늘의 쇠"로 왕과 함께 묻혔습니다.',
        'Smelting iron had not yet spread, so this dagger was buried with the king as "iron of heaven", rarer than gold.',
      ],
      [
        '2016년',
        '2016',
        '이탈리아·이집트 연구진이 X선 형광 분석으로 니켈 약 11%와 코발트를 찾아, 운석 철로 만들었음을 밝혔습니다.',
        'Italian and Egyptian researchers used X-ray fluorescence to find about 11% nickel and traces of cobalt, showing it was made of meteoric iron.',
      ],
    ],
    specs: [220, 342, 320],
    edge: 'blunt',
    price: 4_600_000,
    stock: 3,
    art: {
      blade: { length: 220, width: 34, curve: 0, edge: 'double', tip: 'spear', ridge: true, material: 'meteoric' },
      guard: { type: 'block', width: 54, color: GOLD, accent: '#2f5d9a' },
      grip: { length: 92, color: GOLD, wrap: 'ribbed', wrapColor: GOLD_LIGHT },
      pommel: { type: 'gem', color: GOLD, gem: '#e6ecef' },
    },
  },
  {
    slug: 'kogarasumaru',
    name: ['고가라스마루', '小烏丸', 'Kogarasu Maru'],
    category: 'east',
    kind: 'curved',
    origin: 'JP',
    era: ['나라~헤이안 시대 · 8세기', 'Nara to Heian period · 8th century'],
    summary: [
      '칼끝 절반이 양날인, 곧은 칼에서 휜 칼로 넘어가는 시기의 일본도.',
      'A Japanese sword from the shift from straight to curved blades, its upper half double-edged.',
    ],
    description: [
      `일본 황실 소장 고가라스마루(칼날 62.7cm)를 본떴습니다. 칼날 앞쪽 절반이 양날인 "기사키모로하즈쿠리" 모양과 살짝 휜 칼몸, 하몬을 살렸습니다. ${REPLICA_KO}`,
      `Modelled on the Kogarasu Maru (62.7 cm blade) in the Japanese imperial collection, keeping its kissaki-moroha-zukuri form with a double-edged upper half, its gentle curve and its hamon. ${REPLICA_EN}`,
    ],
    material: [
      '다마하가네 풍 탄소강, 구리 코등이, 상어 가죽·비단 끈',
      'Tamahagane-style carbon steel, copper tsuba, rayskin and silk cord',
    ],
    stories: [
      [
        '전승',
        'Legend',
        '간무 천황 앞에 이세 신궁에서 온 큰 까마귀가 내려와 이 칼을 바쳤다고 해 "작은 까마귀(고가라스)"라는 이름이 붙었다고 전합니다.',
        'Legend says a great crow sent from Ise Shrine descended before Emperor Kanmu and presented the sword, hence the name "little crow" (kogarasu).',
      ],
      [
        '헤이안~현대',
        'Heian to today',
        '헤이케(다이라 가문)의 보검으로 대대로 전해지다가, 메이지 시대에 황실에 바쳐져 지금도 궁내청이 소장합니다.',
        'Handed down as a treasure of the Taira clan, it was presented to the imperial household in the Meiji era and is still held by the Imperial Household Agency.',
      ],
    ],
    specs: [627, 860, 900],
    edge: 'sharp',
    price: 9_800_000,
    stock: 2,
    art: {
      blade: { length: 627, width: 30, curve: 12, edge: 'single', tip: 'spear', ridge: true, hamon: true },
      guard: { type: 'disc', width: 72, color: '#3a3532', accent: GOLD },
      grip: { length: 230, color: '#2a2522', wrap: 'diamond', wrapColor: '#1f1c1a' },
      pommel: { type: 'cap', color: '#3a3532' },
    },
  },
  legend({
    slug: 'kladenets',
    name: ['크라데네츠', 'Меч-кладенец', 'Kladenets'],
    origin: 'RU',
    source: ['러시아 민담', 'Russian folklore'],
    summary: [
      '스스로 적을 벤다는 러시아 민담의 보검.',
      'The treasure sword of Russian folk tales that cuts down foes on its own.',
    ],
    description: [
      '민담 속 용사의 곧은 검처럼 피 홈이 선 넓은 칼날, 은빛 십자 코등이와 둥근 끝장식으로 그렸습니다.',
      'Drawn like the straight sword of a folk-tale hero: a broad fullered blade, silver cross guard and lobed pommel.',
    ],
    story: [
      '민담',
      'Folk tale',
      '용사는 큰 돌 밑이나 옛 무덤에서 이 검을 찾아내고, 검은 저절로 휘둘러져 머리 여럿 달린 뱀 즈메이를 벤다고 합니다. "사모세크(스스로 베는 검)"라고도 부릅니다.',
      'The hero finds it under a great stone or in an ancient barrow, and it swings itself to slay the many-headed serpent Zmey. It is also called samosek, "the self-cutting sword".',
    ],
    specs: [900, 1100, 1500],
    price: 6_400_000,
    art: {
      blade: { length: 900, width: 52, curve: 0, edge: 'double', tip: 'spear', fuller: true },
      guard: { type: 'cross', width: 200, color: SILVER, accent: GOLD },
      grip: { length: 140, color: '#4a3020', wrap: 'leather' },
      pommel: { type: 'lobed', color: SILVER },
    },
  }),
  legend({
    slug: 'shamshir-e-zomorrodnegar',
    name: ['샴시레 조모로드네가르', 'شمشیر زمردنگار', 'Shamshir-e Zomorrodnegar'],
    kind: 'curved',
    origin: 'IR',
    source: ['페르시아 이야기 「아미르 아르살란」', 'Persian romance · Amir Arsalan'],
    summary: [
      '마귀를 벨 수 있는 단 하나의 칼이라는 에메랄드 박힌 샴시르.',
      'The emerald-studded shamshir said to be the only blade that can wound the demon.',
    ],
    description: [
      '크게 휜 샴시르 칼날에 금빛 별 상감을 넣고, 코등이와 끝장식에 에메랄드빛 보석을 박았습니다.',
      'A deeply curved shamshir blade with gilt star inlay, and emerald-toned gems set in the guard and pommel.',
    ],
    story: [
      '19세기',
      '19th century',
      '카자르 왕조의 이야기꾼이 들려준 「아미르 아르살란」에서 이 칼은 솔로몬 왕의 것이었고, 강철 갑옷을 두른 마귀 풀라드 제레를 벨 수 있는 유일한 무기로 나옵니다.',
      'In Amir Arsalan, told by a Qajar court storyteller, the sword once belonged to King Solomon and is the only weapon able to wound the steel-armoured demon Fulad-zereh.',
    ],
    specs: [800, 960, 1100],
    price: 7_400_000,
    art: {
      blade: { length: 800, width: 36, curve: 95, edge: 'single', tip: 'spear', inscription: 'stars' },
      guard: { type: 'cross', width: 110, color: GOLD, accent: EMERALD },
      grip: { length: 120, color: '#2a1a12', wrap: 'leather' },
      pommel: { type: 'gem', color: GOLD, gem: EMERALD },
    },
  }),
];
