// 이 파일은 로직이 거의 없는 "자료" 파일입니다. 도검 한 점이 객체 하나이고, 칸의 뜻은 catalog/build.ts의 CatalogEntry(시드 16점은 @snb/domain의 Sword)에 적혀 있습니다.
import { AMBER, GOLD, GOLD_LIGHT, RUBY, SAPPHIRE } from './legend-kit';

import type { CatalogEntry, Pair, StoryRow } from './build';
import type { CountryCode, SwordArt, SwordDiscount, SwordKind } from '@snb/domain';

/**
 * 전설 금속으로 만든 도검(1.16.0, 시드 버전 20). 미스릴·오리하르콘·아다만트·다마스쿠스강·운철·히히이로카네·우루, 금속마다
 * 장검·단검·레이피어·대검·도 다섯 형태를 고르게 둡니다. 특정 작품의 인물·무기는 옮기지 않고, 금속 이름만 신화·전승에서 유래한
 * 일반 개념으로 씁니다. 금속 자체로 만든 것이 아니라 그 빛깔과 무늬를 입힌 장식품이므로 날은 세우지 않습니다.
 */

const NOTE_KO =
  '전설 속 금속을 실제로 쓴 것이 아니라 그 빛깔과 무늬를 입혀 상상해 만든 장식품이며, 날은 세우지 않았습니다.';
const NOTE_EN =
  'Not made of the legendary metal itself: an imagined display piece finished in its colour and pattern, with no edge.';

type Metal = 'mithril' | 'orichalcum' | 'adamantite' | 'damascus' | 'meteoric' | 'hihiirokane' | 'uru';
type Form = 'longsword' | 'dagger' | 'rapier' | 'greatsword' | 'curved';

interface MetalStyle {
  /** 주소 앞부분 */
  slug: string;
  /** [한국어 금속 이름, 원어 금속 이름, 영어 금속 이름] */
  name: readonly [ko: string, original: string, en: string];
  /** 시대 칸에 보이는 전승 출전 */
  source: Pair;
  origin: CountryCode;
  material: Pair;
  /** 손잡이 쪽 색: 코등이, 코등이 장식, 손잡이 바탕, 손잡이 끈, 끝장식 보석 */
  hilt: { guard: string; accent: string; grip: string; wrap: string; gem: string };
}

const METALS: Record<Metal, MetalStyle> = {
  mithril: {
    slug: 'mithril',
    name: ['미스릴', 'Mithril', 'Mithril'],
    source: ['20세기 판타지 문학에서 퍼진 금속', 'A metal from 20th-century fantasy literature'],
    origin: 'GB',
    material: [
      '스테인리스강(날 없음)에 은청색 진공 코팅, 은도금 황동, 유리 보석',
      'Stainless steel (unsharpened) with a silver-blue vacuum coating, silver-plated brass, glass gem',
    ],
    hilt: { guard: '#b7c2cc', accent: SAPPHIRE, grip: '#2f3f55', wrap: '#c8d4e0', gem: '#8fb6dc' },
  },
  orichalcum: {
    slug: 'orichalcum',
    name: ['오리하르콘', 'ὀρείχαλκος', 'Orichalcum'],
    source: ['그리스 전승 · 플라톤 「크리티아스」', 'Greek tradition · Plato’s Critias'],
    origin: 'GR',
    material: [
      '스테인리스강(날 없음)에 붉은 금빛 진공 코팅, 금도금 황동, 유리 보석',
      'Stainless steel (unsharpened) with a red-gold vacuum coating, gilt brass, glass gem',
    ],
    hilt: { guard: GOLD_LIGHT, accent: RUBY, grip: '#5a2a1c', wrap: '#c46a36', gem: RUBY },
  },
  adamantite: {
    slug: 'adamant',
    name: ['아다만트', 'ἀδάμας', 'Adamant'],
    source: ['그리스 신화 · 헤시오도스 「신통기」', 'Greek myth · Hesiod’s Theogony'],
    origin: 'GR',
    material: [
      '스테인리스강(날 없음)에 검푸른 DLC 코팅, 흑색 강철, 유리 보석',
      'Stainless steel (unsharpened) with a blue-black DLC coating, blackened steel, glass gem',
    ],
    hilt: { guard: '#2d343c', accent: '#7f93a8', grip: '#1d2126', wrap: '#4a5662', gem: '#9fb1c4' },
  },
  damascus: {
    slug: 'damascus',
    name: ['전설의 다마스쿠스강', 'فولاد دمشقی', 'Legendary Damascus Steel'],
    source: ['중동 전설 · 다마스쿠스강', 'Middle Eastern legend · Damascus steel'],
    origin: 'IN',
    material: [
      '물결무늬 적층강(날 없음), 황동, 가죽 손잡이, 유리 보석',
      'Pattern-welded steel (unsharpened), brass, leather grip, glass gem',
    ],
    hilt: { guard: '#9c7f48', accent: '#2f7a5a', grip: '#3e2a1c', wrap: '#6b4a2a', gem: '#2f7a5a' },
  },
  meteoric: {
    slug: 'star-metal',
    name: ['운철', '隕鐵', 'Star Metal'],
    source: ['하늘의 쇠 전승 · 운석 철', 'Sky-iron traditions · meteoric iron'],
    origin: 'EG',
    material: [
      '비드만슈테텐 무늬를 산으로 드러낸 니켈강(날 없음), 흑색 강철, 무명 끈, 수정',
      'Nickel steel (unsharpened) etched to show a Widmanstätten pattern, blackened steel, cotton cord, quartz',
    ],
    hilt: { guard: '#4a4c52', accent: GOLD, grip: '#2a2a30', wrap: '#7a6a4a', gem: '#d8e0ec' },
  },
  hihiirokane: {
    slug: 'hihiirokane',
    name: ['히히이로카네', 'ヒヒイロカネ', 'Hihiirokane'],
    source: ['일본 전승 · 「다케우치 문서」', 'Japanese occult lore · the Takenouchi Documents'],
    origin: 'JP',
    material: [
      '스테인리스강(날 없음)에 붉은 진공 코팅, 구리 합금 코등이, 비단 끈',
      'Stainless steel (unsharpened) with a crimson vacuum coating, copper-alloy guard, silk cord',
    ],
    hilt: { guard: '#7a2418', accent: GOLD, grip: '#2a1a16', wrap: '#b5301e', gem: AMBER },
  },
  uru: {
    slug: 'uru',
    name: ['우루', 'Uru', 'Uru'],
    source: ['북유럽 신화의 현대 재해석', 'Modern retellings of Norse myth'],
    origin: 'NO',
    material: [
      '스테인리스강(날 없음)에 잿빛 블루잉, 강철, 가죽 손잡이, 유리 보석',
      'Stainless steel (unsharpened) with a grey bluing, steel, leather grip, glass gem',
    ],
    hilt: { guard: '#3a3f48', accent: '#9cc4ec', grip: '#2b2520', wrap: '#5a4a3a', gem: '#9cc4ec' },
  },
};

/** 형태마다 [한국어, 영어] 이름 뒷부분, 형태 분류, 제원 */
const FORMS: Record<
  Form,
  { name: Pair; kind: SwordKind; specs: readonly [blade: number, total: number, weight: number] }
> = {
  longsword: { name: ['장검', 'Longsword'], kind: 'straight', specs: [900, 1180, 1500] },
  dagger: { name: ['단검', 'Dagger'], kind: 'dagger', specs: [280, 420, 450] },
  rapier: { name: ['레이피어', 'Rapier'], kind: 'straight', specs: [1000, 1200, 1200] },
  greatsword: { name: ['대검', 'Greatsword'], kind: 'great', specs: [1250, 1700, 3000] },
  curved: { name: ['도', 'Sabre'], kind: 'curved', specs: [760, 1040, 1100] },
};

/** 형태마다 같은 칼날 모양에 금속 재질과 손잡이 색을 입힙니다. 도는 금속에 따라 휘는 정도와 칼끝을 바꿉니다. */
function formArt(metal: Metal, form: Form): SwordArt {
  const { hilt } = METALS[metal];
  const material = metal;
  switch (form) {
    case 'longsword':
      return {
        blade: {
          length: 900,
          width: 50,
          curve: 0,
          edge: 'double',
          tip: 'spear',
          ridge: true,
          material,
        },
        guard: { type: 'cross', width: 220, color: hilt.guard, accent: hilt.accent },
        grip: { length: 230, color: hilt.grip, wrap: 'wire', wrapColor: hilt.wrap },
        pommel: { type: 'gem', color: hilt.guard, gem: hilt.gem },
      };
    case 'dagger':
      return {
        blade: { length: 280, width: 38, curve: 0, edge: 'double', tip: 'spear', ridge: true, material },
        guard: { type: 'quillon', width: 90, color: hilt.guard, accent: hilt.accent },
        grip: { length: 110, color: hilt.grip, wrap: 'cord', wrapColor: hilt.wrap },
        pommel: { type: 'ball', color: hilt.guard },
      };
    case 'rapier':
      return {
        blade: { length: 1000, width: 22, curve: 0, edge: 'double', tip: 'needle', ridge: true, material },
        guard: { type: 'swept', width: 150, color: hilt.guard, accent: hilt.accent },
        grip: { length: 150, color: hilt.grip, wrap: 'wire', wrapColor: hilt.wrap },
        pommel: { type: 'ball', color: hilt.guard },
      };
    case 'greatsword':
      return {
        blade: {
          length: 1250,
          width: 62,
          curve: 0,
          edge: 'double',
          tip: 'spear',
          ridge: true,
          material,
        },
        guard: { type: 'cross', width: 340, color: hilt.guard, accent: hilt.accent },
        grip: { length: 400, color: hilt.grip, wrap: 'leather', wrapColor: hilt.wrap },
        pommel: { type: 'lobed', color: hilt.guard },
      };
    case 'curved':
      return metal === 'hihiirokane' || metal === 'meteoric'
        ? {
            // 일본도 꼴(다치): 휜 칼날, 칼끝 휨, 하몬
            blade: { length: 760, width: 32, curve: 22, edge: 'single', tip: 'kissaki', hamon: true, material },
            guard: { type: 'disc', width: 78, color: hilt.guard, accent: hilt.accent },
            grip: { length: 260, color: hilt.grip, wrap: 'diamond', wrapColor: hilt.wrap },
            pommel: { type: 'cap', color: hilt.guard },
          }
        : {
            // 샴시르·세이버 꼴: 크게 휜 칼날과 새부리 끝장식
            blade: { length: 760, width: 34, curve: 70, edge: 'single', tip: 'spear', material },
            guard: { type: 'cross', width: 110, color: hilt.guard, accent: hilt.accent },
            grip: { length: 130, color: hilt.grip, wrap: 'leather', wrapColor: hilt.wrap },
            pommel: { type: 'beak', color: hilt.guard },
          };
  }
}

interface MetalSwordText {
  summary: Pair;
  /** 장식품 안내 문구는 자동으로 붙습니다. */
  description: Pair;
  story: StoryRow;
  price: number;
  stock?: number;
  discount?: SwordDiscount;
  /** 이름 원어를 따로 적을 때(예: 일본어 칼 이름). 없으면 금속 원어 이름(영어와 같으면 영어 이름) */
  original?: string;
}

function metalSword(metal: Metal, form: Form, text: MetalSwordText): CatalogEntry {
  const style = METALS[metal];
  const shape = FORMS[form];
  const [nameKo, nameOriginal, nameEn] = style.name;
  const en = `${nameEn} ${shape.name[1]}`;
  // 원어 이름이 영어 이름과 같으면 화면에 한 번만 보입니다.
  const original = text.original ?? (nameOriginal === nameEn ? en : nameOriginal);
  return {
    slug: `${style.slug}-${form}`,
    name: [`${nameKo} ${shape.name[0]}`, original, en],
    category: 'metal',
    kind: shape.kind,
    origin: style.origin,
    era: style.source,
    summary: text.summary,
    description: [`${text.description[0]} ${NOTE_KO}`, `${text.description[1]} ${NOTE_EN}`],
    material: style.material,
    stories: [text.story],
    specs: shape.specs,
    edge: 'blunt',
    price: text.price,
    stock: text.stock ?? 3,
    ...(text.discount ? { discount: text.discount } : {}),
    art: formArt(metal, form),
  };
}

export const METAL_ENTRIES: CatalogEntry[] = [
  // 미스릴: 은청색 광택 띠
  metalSword('mithril', 'longsword', {
    summary: [
      '은처럼 빛나되 강철보다 단단하다는 가벼운 금속의 장검.',
      'A longsword of the light metal said to shine like silver yet outlast steel.',
    ],
    description: [
      '칼날을 따라 흐르는 은청색 광택 띠 두 줄로, 빛을 받으면 물처럼 번지는 미스릴의 윤을 옮겼습니다. 피 홈과 사파이어빛 코등이 장식을 더했습니다.',
      'Two silver-blue bands of sheen run along the blade, giving the watery lustre told of mithril, with a fuller and sapphire-toned guard.',
    ],
    story: [
      '20세기',
      '20th century',
      '미스릴은 20세기 영국 판타지 문학에서 처음 쓰인 이름으로, 지어낸 요정 말로 "회색 광채"를 뜻합니다. 그 뒤 수많은 소설과 게임이 가볍고 단단한 은빛 금속의 일반 이름으로 썼습니다.',
      'Mithril was coined in 20th-century English fantasy literature, from an invented elvish tongue meaning "grey glitter". Countless novels and games since have used it as the general name for a light, hard, silvery metal.',
    ],
    price: 7_400_000,
    discount: { rate: 10, endsAt: '2027-12-31' },
  }),
  metalSword('mithril', 'dagger', {
    summary: ['손바닥에 올려도 가볍다는 미스릴 단검.', 'A mithril dagger said to weigh almost nothing in the palm.'],
    description: [
      '능선이 선 짧은 양날에 은청색 광택을 입혀, 어두운 곳에서도 희미하게 빛난다는 이야기를 살렸습니다.',
      'A short ridged double edge finished in silver-blue sheen, after the tales that it glimmers even in the dark.',
    ],
    story: [
      '전승',
      'Lore',
      '이야기 속 미스릴은 깊은 산속 광맥에서만 나고, 녹슬거나 빛이 바래지 않아 대를 이어 물려준다고 합니다.',
      'In the stories mithril is mined only from deep mountain veins, never tarnishes, and is handed down through generations.',
    ],
    price: 2_600_000,
  }),
  metalSword('mithril', 'rapier', {
    summary: [
      '가벼움을 살려 찌르기에 맞춘 미스릴 레이피어.',
      'A mithril rapier made for the thrust, trading on the metal’s lightness.',
    ],
    description: [
      '바늘처럼 가는 칼날과 휘감긴 손잡이를 은청색으로 맞추고, 칼날 가운데 광택 띠가 끝까지 이어지게 그렸습니다.',
      'A needle-thin blade and swept hilt matched in silver-blue, with the band of sheen running to the point.',
    ],
    story: [
      '전승',
      'Lore',
      '가벼운데도 휘지 않는다는 성질 때문에, 이야기 속 미스릴은 갑옷 고리와 가는 칼에 가장 먼저 쓰입니다.',
      'Because it is light yet will not bend, mithril in the stories goes first into mail rings and slender blades.',
    ],
    price: 5_600_000,
  }),
  metalSword('mithril', 'greatsword', {
    summary: [
      '큰 칼을 한 손처럼 휘두르게 한다는 미스릴 대검.',
      'A mithril greatsword said to swing as if it were one-handed.',
    ],
    description: [
      '1.2m 넘는 칼날 전체에 은청색 광택 띠를 두르고, 넓은 코등이 끝에 사파이어빛 장식을 달았습니다.',
      'Silver-blue sheen runs the length of a blade over 1.2 m, with sapphire-toned finials on the broad guard.',
    ],
    story: [
      '전승',
      'Lore',
      '판타지 이야기에서는 같은 크기의 강철 칼보다 훨씬 가벼워, 대검을 미스릴로 벼리면 누구나 들 수 있다고 과장하곤 합니다.',
      'Fantasy tales often exaggerate that a greatsword forged of mithril is so much lighter than steel that anyone could lift it.',
    ],
    price: 10_800_000,
    stock: 2,
  }),
  metalSword('mithril', 'curved', {
    summary: ['은청색으로 크게 휜 미스릴 도.', 'A deeply curved mithril sabre in silver-blue.'],
    description: [
      '크게 휜 외날을 따라 광택 띠가 함께 휘어, 칼을 비스듬히 기울이면 빛이 칼끝으로 흐르는 듯 보입니다.',
      'The bands of sheen follow the deep single-edged curve, so light seems to slide to the point as the blade tilts.',
    ],
    story: [
      '전승',
      'Lore',
      '미스릴 이야기는 대장장이가 그 금속을 다루는 비법을 잃어버려 더는 새로 만들 수 없다는 줄거리로 끝나는 일이 많습니다.',
      'Mithril tales often end with the smiths losing the secret of working it, so no more can ever be made.',
    ],
    price: 6_900_000,
  }),

  // 오리하르콘: 붉은 금빛
  metalSword('orichalcum', 'longsword', {
    summary: [
      '아틀란티스의 성벽을 불처럼 빛나게 했다는 금속의 장검.',
      'A longsword of the metal said to make the walls of Atlantis gleam like fire.',
    ],
    description: [
      '붉은 금빛 바탕에 날 쪽 금빛 띠와 비스듬한 결을 넣어, 플라톤이 "불처럼 빛난다"고 적은 오리하르콘을 옮겼습니다.',
      'A red-gold ground with a golden edge band and slanting grain, after Plato’s orichalcum that "flashed like fire".',
    ],
    story: [
      '기원전 4세기',
      '4th century BC',
      '플라톤은 「크리티아스」에서 아틀란티스의 포세이돈 신전 성벽을 오리하르콘으로 덮었고, 그 금속은 금 다음으로 귀했다고 적었습니다.',
      'In the Critias, Plato wrote that the walls of Poseidon’s temple in Atlantis were sheathed in orichalcum, a metal second only to gold in worth.',
    ],
    price: 7_800_000,
  }),
  metalSword('orichalcum', 'dagger', {
    summary: [
      '신전의 제물을 바칠 때 썼을 법한 오리하르콘 단검.',
      'An orichalcum dagger such as might have served at a temple sacrifice.',
    ],
    description: [
      '짧은 양날을 붉은 금빛으로 칠하고, 루비빛 코등이 장식과 금빛 공 모양 끝장식을 달았습니다.',
      'A short double edge in red-gold with ruby-toned quillons and a gilt ball pommel.',
    ],
    story: [
      '기원전 4세기',
      '4th century BC',
      '「크리티아스」에는 아틀란티스의 왕들이 오리하르콘 기둥 앞에서 황소를 바치고 서로 맹세했다는 장면이 있습니다.',
      'The Critias tells how the kings of Atlantis sacrificed a bull before a pillar of orichalcum and swore oaths to one another.',
    ],
    price: 2_900_000,
  }),
  metalSword('orichalcum', 'rapier', {
    summary: ['붉은 금빛 바늘 같은 오리하르콘 레이피어.', 'An orichalcum rapier like a needle of red gold.'],
    description: [
      '가는 칼날 날 쪽을 따라 금빛 띠가 이어지고, 휘감긴 손잡이도 같은 붉은 금빛으로 맞췄습니다.',
      'A golden band runs along the slender edge, and the swept hilt is matched in the same red gold.',
    ],
    story: [
      '고대 그리스',
      'Ancient Greece',
      '오리하르콘(산의 구리)이라는 말은 플라톤보다 앞서 헤시오도스의 시에도 나오며, 헤라클레스의 정강이 받이를 그것으로 만들었다고 합니다.',
      'The word, "mountain copper", appears before Plato in a poem attributed to Hesiod, where Heracles’ greaves are made of it.',
    ],
    price: 5_900_000,
  }),
  metalSword('orichalcum', 'greatsword', {
    summary: [
      '포세이돈의 신전을 지키는 문지기에게 어울릴 대검.',
      'A greatsword fit for a guardian at Poseidon’s temple gate.',
    ],
    description: [
      '긴 칼날에 비스듬한 붉은 금빛 결을 촘촘히 넣고, 넓은 코등이를 금으로 덮었습니다.',
      'Close-set slanting red-gold grain runs down the long blade, and the broad guard is clad in gold.',
    ],
    story: [
      '2015년',
      '2015',
      '시칠리아 젤라 앞바다의 2,600년 된 난파선에서 구리와 아연을 섞은 주괴 39개가 나와, 고대의 오리하르콘이 황동 같은 합금이었으리라는 해석이 힘을 얻었습니다.',
      'Thirty-nine copper-zinc ingots raised from a 2,600-year-old wreck off Gela, Sicily, lent weight to the view that ancient orichalcum was a brass-like alloy.',
    ],
    price: 11_400_000,
    stock: 2,
    discount: { rate: 15 },
  }),
  metalSword('orichalcum', 'curved', {
    summary: [
      '붉은 금빛이 휜 날을 타고 흐르는 오리하르콘 도.',
      'An orichalcum sabre with red-gold light along its curve.',
    ],
    description: [
      '크게 휜 외날의 날 쪽에 금빛 띠를 두르고, 새부리 끝장식과 루비빛 코등이로 마무리했습니다.',
      'A golden band follows the edge of a deep single-edged curve, finished with a beak pommel and ruby-toned guard.',
    ],
    story: [
      '전승',
      'Lore',
      '아틀란티스가 하루 밤낮 만에 바다에 잠겼다는 이야기와 함께, 오리하르콘을 캐던 광산도 함께 사라졌다고 전합니다.',
      'With the tale of Atlantis sinking in a single day and night, the mines of orichalcum are said to have vanished too.',
    ],
    price: 7_100_000,
  }),

  // 아다만트: 검푸른 각진 면
  metalSword('adamantite', 'longsword', {
    summary: [
      '꺾이지 않는다는 뜻의 이름을 가진 금속의 장검.',
      'A longsword of the metal whose very name means "unbreakable".',
    ],
    description: [
      '검푸른 바탕에 가운데 능선과 지그재그로 오가는 면 경계를 새겨, 깎아 낸 듯 단단한 아다만트의 결을 그렸습니다.',
      'A blue-black ground with a central ridge and zigzag facet lines, giving the cut-stone hardness of adamant.',
    ],
    story: [
      '기원전 8~7세기',
      '8th–7th century BC',
      '헤시오도스의 「신통기」에서 대지의 여신 가이아는 잿빛 아다만트로 큰 낫을 만들어 크로노스에게 주고, 크로노스는 그것으로 하늘의 신 우라노스를 물리칩니다.',
      'In Hesiod’s Theogony, Gaia makes a great sickle of grey adamant and gives it to Kronos, who uses it to overthrow the sky god Ouranos.',
    ],
    price: 8_200_000,
  }),
  metalSword('adamantite', 'dagger', {
    summary: ['무엇에도 흠이 나지 않는다는 아다만트 단검.', 'An adamant dagger said to take no scratch from anything.'],
    description: [
      '짧은 칼날에도 지그재그 면 경계를 새기고, 흑색 강철 코등이에 청회색 장식을 달았습니다.',
      'Zigzag facets cut even the short blade, with blue-grey finials on a blackened steel guard.',
    ],
    story: [
      '고대 그리스',
      'Ancient Greece',
      '아다마스(ἀδάμας)는 "길들일 수 없는"이라는 그리스어로, 처음에는 가장 단단한 금속을, 나중에는 다이아몬드를 가리키게 되었습니다.',
      'Adamas (ἀδάμας) is Greek for "untameable"; it first meant the hardest metal and later came to mean diamond.',
    ],
    price: 3_100_000,
  }),
  metalSword('adamantite', 'rapier', {
    summary: [
      '가늘어도 부러지지 않는다는 아다만트 레이피어.',
      'An adamant rapier said never to snap, however slender.',
    ],
    description: [
      '바늘 같은 칼날에 가운데 능선을 세우고 검푸른 바탕에 차가운 청회색 빛을 얹었습니다.',
      'A raised centre ridge on a needle blade, with cold blue-grey light over a blue-black ground.',
    ],
    story: [
      '고대 그리스',
      'Ancient Greece',
      '그리스 비극에서 프로메테우스를 바위에 묶은 사슬도 끊을 수 없는 아다만트로 만들었다고 합니다.',
      'In Greek tragedy, the chains that bound Prometheus to the rock were made of unbreakable adamant.',
    ],
    price: 6_100_000,
  }),
  metalSword('adamantite', 'greatsword', {
    summary: [
      '산을 가르는 무게를 상상한 아다만트 대검.',
      'An adamant greatsword imagined with the weight to split a mountain.',
    ],
    description: [
      '넓은 칼날 전체에 지그재그 면 경계를 새기고, 흑색 강철로 넓은 코등이와 둥근 끝장식을 만들었습니다.',
      'Zigzag facets run the whole broad blade, with a wide guard and lobed pommel of blackened steel.',
    ],
    story: [
      '중세~근대',
      'Medieval to modern',
      '중세 유럽에서는 아다만트를 자석과 같은 돌로 여기기도 했고, 근대 게임은 "아다만타이트"라는 이름으로 가장 단단한 광석 등급에 올렸습니다.',
      'Medieval Europe sometimes confused adamant with the lodestone, and modern games raised it, as "adamantite", to the hardest grade of ore.',
    ],
    price: 12_200_000,
    stock: 2,
  }),
  metalSword('adamantite', 'curved', {
    summary: [
      '크로노스의 낫을 떠올리게 하는 크게 휜 아다만트 도.',
      'A deeply curved adamant sabre recalling the sickle of Kronos.',
    ],
    description: [
      '크게 휜 외날에 면 경계를 따라 새기고, 검은 새부리 끝장식으로 무게중심을 손잡이 쪽에 두었습니다.',
      'Facet lines follow the deep single-edged curve, and a black beak pommel keeps the balance toward the hand.',
    ],
    story: [
      '고대 그리스',
      'Ancient Greece',
      '페르세우스가 메두사의 목을 벤 낫 칼 하르페도 아다만트로 만들었다는 이야기가 있습니다.',
      'Some tellings say the harpe with which Perseus beheaded Medusa was also made of adamant.',
    ],
    price: 7_600_000,
  }),

  // 전설의 다마스쿠스강: 물결 단조 무늬
  metalSword('damascus', 'longsword', {
    summary: [
      '물결무늬가 흐르는 전설 속 다마스쿠스강 장검.',
      'A longsword of legendary Damascus steel, its watered pattern flowing.',
    ],
    description: [
      '칼날 전체에 겹겹이 흐르는 물결 단조 무늬를 넣어, 물 위에 기름이 번진 듯한 다마스쿠스강의 결을 옮겼습니다.',
      'Layered, flowing water patterns cover the blade, after the oil-on-water grain of Damascus steel.',
    ],
    story: [
      '3~18세기',
      '3rd–18th century',
      '인도·스리랑카의 도가니에서 녹여 만든 우츠강 덩이가 다마스쿠스에서 칼로 벼려지며, 칼날의 물결무늬가 다마스쿠스강이라는 이름으로 이름을 떨쳤습니다.',
      'Crucible ingots of wootz steel from India and Sri Lanka were forged into blades in Damascus, and their watered pattern grew famous as Damascus steel.',
    ],
    price: 6_600_000,
  }),
  metalSword('damascus', 'dagger', {
    summary: [
      '떨어지는 비단 수건을 갈랐다는 이야기의 다마스쿠스 단검.',
      'A Damascus dagger after the tale of cutting a falling silk scarf.',
    ],
    description: [
      '짧은 칼날에도 물결무늬를 촘촘히 넣고, 초록 보석빛 코등이 장식과 가죽 손잡이를 달았습니다.',
      'Dense watered patterns even on the short blade, with emerald-toned quillons and a leather grip.',
    ],
    story: [
      '1825년',
      '1825',
      '살라딘이 다마스쿠스 칼로 공중에 띄운 비단 쿠션을 갈랐다는 장면은 19세기 역사소설이 퍼뜨린 이야기로, 다마스쿠스강의 전설을 키웠습니다.',
      'The scene of Saladin slicing a silk cushion in mid-air with a Damascus blade comes from a 19th-century historical novel, and it swelled the legend of the steel.',
    ],
    price: 2_400_000,
  }),
  metalSword('damascus', 'rapier', {
    summary: ['물결무늬 칼날의 다마스쿠스 레이피어.', 'A Damascus rapier with a watered blade.'],
    description: [
      '가는 칼날에 물결무늬가 길게 늘어지도록 그리고, 황동 휘감긴 손잡이를 달았습니다.',
      'The watered pattern is drawn out long along the slender blade, with a brass swept hilt.',
    ],
    story: [
      '18세기',
      '18th century',
      '우츠강을 만드는 비법은 18세기 무렵 끊겨, 그 뒤로 다마스쿠스강은 다시 만들 수 없는 전설의 금속으로 이야기되었습니다.',
      'The secret of making wootz died out around the 18th century, after which Damascus steel was spoken of as a legendary metal no one could remake.',
    ],
    price: 5_200_000,
  }),
  metalSword('damascus', 'greatsword', {
    summary: [
      '넓은 칼날에 물결이 겹친 다마스쿠스 대검.',
      'A Damascus greatsword with waves layered over its broad blade.',
    ],
    description: [
      '피 홈 없이 넓게 둔 칼날 전체를 물결무늬로 채우고, 황동 코등이와 둥근 끝장식으로 마무리했습니다.',
      'The broad blade is left without a fuller so the waves fill it entirely, finished with a brass guard and lobed pommel.',
    ],
    story: [
      '2006년',
      '2006',
      '독일 연구진이 17세기 다마스쿠스 칼날을 전자현미경으로 보고 탄소 나노 구조를 찾아내, 그 단단함의 비밀이 다시 관심을 모았습니다.',
      'German researchers examining a 17th-century Damascus blade under an electron microscope found carbon nanostructures, reviving interest in the secret of its strength.',
    ],
    price: 9_600_000,
    stock: 2,
  }),
  metalSword('damascus', 'curved', {
    summary: ['샴시르처럼 크게 휜 다마스쿠스 도.', 'A Damascus sabre curved deeply like a shamshir.'],
    description: [
      '크게 휜 외날을 따라 물결무늬가 함께 휘고, 새부리 끝장식과 초록 보석빛 코등이를 달았습니다.',
      'The watered pattern bends with the deep single-edged curve, with a beak pommel and emerald-toned guard.',
    ],
    story: [
      '중세',
      'Middle Ages',
      '십자군 이야기에서는 다마스쿠스 칼이 유럽 기사의 칼을 단번에 베었다고 과장되며, 페르시아식 휜 칼의 상징이 되었습니다.',
      'Crusade stories exaggerated that Damascus blades cut European knights’ swords in one stroke, and they became the emblem of the curved Persian sword.',
    ],
    price: 6_200_000,
    discount: { rate: 10 },
  }),

  // 운철(스타메탈): 비드만슈테텐 격자
  metalSword('meteoric', 'longsword', {
    summary: [
      '하늘에서 떨어진 쇠로 벼렸다는 별의 장검.',
      'A star-metal longsword, as if forged of iron fallen from the sky.',
    ],
    description: [
      '어두운 잿빛 바탕에 세 방향으로 엇갈린 결과 반짝이는 점을 넣어, 운석 철을 산에 담갔을 때 드러나는 비드만슈테텐 무늬를 옮겼습니다.',
      'A dark grey ground with grain crossing three ways and glinting points, after the Widmanstätten pattern that appears when meteoric iron is etched.',
    ],
    story: [
      '고대 이집트',
      'Ancient Egypt',
      '고대 이집트 사람들은 쇠를 "하늘의 쇠(비아 엔 페트)"라고 불렀고, 처음 손에 넣은 쇠는 대부분 운석에서 온 것이었습니다.',
      'Ancient Egyptians called iron "iron of heaven" (bia-n-pet), and most of the first iron they held came from meteorites.',
    ],
    price: 7_900_000,
  }),
  metalSword('meteoric', 'dagger', {
    summary: ['파라오의 단검을 떠올리게 하는 운철 단검.', 'A star-metal dagger recalling the pharaoh’s dagger.'],
    description: [
      '짧은 칼날 전체에 운철 격자 무늬를 넣고, 금빛 코등이와 수정 끝장식을 달았습니다.',
      'The short blade is covered in the meteoric lattice, with a gilt guard and quartz-toned pommel.',
    ],
    story: [
      '2016년',
      '2016',
      '투탕카멘 무덤에서 나온 쇠 단검을 X선 형광 분석한 결과, 니켈과 코발트 비율이 운석과 같아 하늘에서 떨어진 쇠로 만든 것으로 밝혀졌습니다.',
      'X-ray fluorescence analysis of the iron dagger from Tutankhamun’s tomb showed nickel and cobalt in meteoritic proportions: it was made of iron fallen from the sky.',
    ],
    price: 3_400_000,
  }),
  metalSword('meteoric', 'rapier', {
    summary: ['별빛 점이 박힌 운철 레이피어.', 'A star-metal rapier flecked with points of starlight.'],
    description: [
      '가는 칼날에 짧은 격자 결과 반짝이는 점을 늘어놓고, 흑색 강철 휘감긴 손잡이에 금빛 장식을 더했습니다.',
      'Short lattice grain and glinting points run down the slender blade, with gilt accents on a blackened swept hilt.',
    ],
    story: [
      '전승',
      'Lore',
      '티베트에서는 하늘에서 떨어진 쇠붙이(톡차)를 몸에 지니면 벼락과 나쁜 기운을 막는다고 믿었습니다.',
      'In Tibet, pieces of sky-fallen metal (thokcha) were carried in the belief that they warded off lightning and evil.',
    ],
    price: 6_000_000,
  }),
  metalSword('meteoric', 'greatsword', {
    summary: [
      '떨어진 별 하나를 통째로 벼린 듯한 운철 대검.',
      'A star-metal greatsword, as if a whole fallen star were forged into it.',
    ],
    description: [
      '긴 칼날 전체에 운철 격자를 넣고 피 홈을 따라 반짝이는 점을 흩었습니다. 손잡이는 무명 끈으로 감았습니다.',
      'The meteoric lattice runs the full length of the blade with glinting points along the fuller; the grip is bound in cotton cord.',
    ],
    story: [
      '전승',
      'Lore',
      '하늘에서 쇠가 떨어진다는 이야기는 여러 문명에 있어, 운석 철로 만든 칼은 신이 내린 칼로 여겨졌습니다.',
      'Many civilisations told of iron falling from heaven, and blades of meteoric iron were held to be swords sent by the gods.',
    ],
    price: 11_800_000,
    stock: 2,
  }),
  metalSword('meteoric', 'curved', {
    summary: [
      '운석으로 칼을 벼린 근대 일본의 이야기를 따른 운철 도.',
      'A star-metal sabre after the modern Japanese tale of a sword forged from a meteorite.',
    ],
    description: [
      '휜 일본도 꼴 칼날에 운철 격자와 하몬을 함께 넣고, 흑색 강철 코등이에 금빛 테를 둘렀습니다.',
      'A curved Japanese-style blade carries both the meteoric lattice and a hamon, with a gilt rim on a blackened guard.',
    ],
    story: [
      '1898년',
      '1898',
      '일본의 에노모토 다케아키는 도야마에 떨어진 시라하기 운석으로 칼 몇 자루를 벼리게 하고 "유성도(流星刀)"라고 이름 지었습니다.',
      'In Japan, Enomoto Takeaki had several swords forged from the Shirahagi meteorite that fell in Toyama and named them "meteor swords" (ryūseitō).',
    ],
    price: 7_300_000,
    original: '隕鐵の刀',
  }),

  // 히히이로카네: 붉은 불꽃빛
  metalSword('hihiirokane', 'longsword', {
    summary: [
      '불꽃처럼 붉게 빛나 녹슬지 않는다는 금속의 장검.',
      'A longsword of the metal said to glow flame-red and never rust.',
    ],
    description: [
      '진홍 바탕의 날을 따라 칼끝 쪽으로 일렁이는 불꽃빛 띠를 넣어, 이름 그대로 "붉고 붉은 빛의 금속"을 그렸습니다.',
      'A flame-like band flickers toward the point along a crimson edge, drawing the "scarlet-hued metal" its name describes.',
    ],
    story: [
      '1930년대',
      '1930s',
      '히히이로카네는 1930년대에 세상에 알려진 「다케우치 문서」에 나오는 고대 일본의 금속으로, 이 문서는 학계에서 근대에 지어낸 위서로 봅니다.',
      'Hihiirokane is an ancient Japanese metal named in the Takenouchi Documents made public in the 1930s, which scholars regard as a modern forgery.',
    ],
    price: 7_700_000,
    original: '緋緋色金の剣',
  }),
  metalSword('hihiirokane', 'dagger', {
    summary: ['손에 쥐면 따뜻하다는 히히이로카네 단검.', 'A hihiirokane dagger said to feel warm in the hand.'],
    description: [
      '짧은 양날에 불꽃빛 띠를 넣고, 구리빛 코등이에 진홍 끈을 감았습니다.',
      'A flame band on a short double edge, with crimson cord on a copper-toned guard.',
    ],
    story: [
      '전승',
      'Lore',
      '전승 속 히히이로카네는 금보다 가볍고 다이아몬드보다 단단하며, 만지면 차갑지 않고 따뜻하다고 합니다.',
      'In the lore, hihiirokane is lighter than gold, harder than diamond, and warm rather than cold to the touch.',
    ],
    price: 2_800_000,
    original: '緋緋色金の短刀',
  }),
  metalSword('hihiirokane', 'rapier', {
    summary: ['진홍빛 바늘 같은 히히이로카네 레이피어.', 'A hihiirokane rapier like a crimson needle.'],
    description: [
      '가는 칼날의 날을 따라 불꽃빛이 이어지고, 휘감긴 손잡이는 짙은 구리빛으로 맞췄습니다.',
      'Flame light runs along the slender edge, with the swept hilt matched in deep copper.',
    ],
    story: [
      '전승',
      'Lore',
      '「다케우치 문서」를 믿는 이들은 삼종신기의 거울과 칼이 히히이로카네로 만들어졌다고 주장하기도 했습니다.',
      'Believers in the Takenouchi Documents even claimed that the mirror and sword of the imperial regalia were made of hihiirokane.',
    ],
    price: 5_800_000,
  }),
  metalSword('hihiirokane', 'greatsword', {
    summary: [
      '아궁이 불처럼 붉게 타오르는 히히이로카네 대검.',
      'A hihiirokane greatsword burning red like a forge fire.',
    ],
    description: [
      '긴 칼날 날 쪽 전체에 불꽃 혀가 칼끝 쪽으로 솟는 띠를 두르고, 구리빛 코등이를 넓게 펼쳤습니다.',
      'Tongues of flame rise toward the point along the whole edge of the long blade, with a broad copper-toned guard.',
    ],
    story: [
      '전승',
      'Lore',
      '히히이로카네는 오래전에 캐는 법과 다루는 법이 모두 잊혀, 지금은 남은 조각조차 찾을 수 없다고 전합니다.',
      'It is said that both the mining and the working of hihiirokane were forgotten long ago, so not even a fragment remains.',
    ],
    price: 11_200_000,
    stock: 2,
    original: '緋緋色金の大剣',
  }),
  metalSword('hihiirokane', 'curved', {
    summary: ['붉은 하몬이 타오르는 히히이로카네 다치.', 'A hihiirokane tachi with a burning red hamon.'],
    description: [
      '휜 다치 칼날의 하몬 위로 불꽃빛이 일렁이게 그리고, 진홍 끈을 마름모로 감았습니다.',
      'Flame light flickers over the hamon of a curved tachi blade, with crimson cord wrapped in diamonds.',
    ],
    story: [
      '전승',
      'Lore',
      '전승에서는 히히이로카네를 두드려 펴면 끝없이 얇아지고, 그 빛이 아지랑이처럼 흔들린다고 합니다.',
      'The lore says hihiirokane hammers out ever thinner without end, its glow shimmering like a heat haze.',
    ],
    price: 8_400_000,
    discount: { rate: 10, startsAt: '2027-01-01', endsAt: '2027-03-31' },
    original: '緋緋色金の太刀',
  }),

  // 우루: 잿빛 바탕의 푸른 번개 결
  metalSword('uru', 'longsword', {
    summary: [
      '신들의 대장간에서 벼렸다는 잿빛 금속의 장검.',
      'A longsword of the grey metal said to be worked in the forges of the gods.',
    ],
    description: [
      '잿빛 블루잉 바탕에 칼날을 따라 갈라지는 푸른 번개 결을 넣어, 벼락을 담았다는 금속의 이야기를 그렸습니다.',
      'Blue lightning veins fork along a grey-blued blade, after the tales of a metal that holds the thunderbolt.',
    ],
    story: [
      '13세기',
      '13th century',
      '「산문 에다」에서 난쟁이 대장장이 브로크와 에이트리는 풀무질이 끊기는 시련 속에서도 토르의 망치 묠니르를 벼려 냅니다. 우루는 이 전승을 바탕으로 현대 창작이 지은, 신들의 금속을 뜻하는 이름입니다.',
      'In the Prose Edda the dwarf smiths Brokkr and Eitri forge Thor’s hammer Mjölnir despite a fly’s attempt to break their bellows. Uru is a name modern fiction coined from that lore for the metal of the gods.',
    ],
    price: 7_500_000,
  }),
  metalSword('uru', 'dagger', {
    summary: ['벼락이 흐르는 듯한 우루 단검.', 'An uru dagger as if lightning ran through it.'],
    description: [
      '짧은 칼날에도 푸른 번개 결이 갈라지게 그리고, 잿빛 코등이에 하늘빛 장식을 달았습니다.',
      'Blue lightning forks even through the short blade, with sky-blue finials on a grey guard.',
    ],
    story: [
      '전승',
      'Lore',
      '북유럽 신화의 난쟁이들은 땅속 대장간에서 신들의 보물을 만들었고, 그 솜씨는 신들도 흉내 낼 수 없었다고 합니다.',
      'The dwarves of Norse myth made the gods’ treasures in forges under the earth, with a skill even the gods could not match.',
    ],
    price: 2_700_000,
  }),
  metalSword('uru', 'rapier', {
    summary: ['번개 한 줄기처럼 가는 우루 레이피어.', 'An uru rapier as slender as a single bolt of lightning.'],
    description: [
      '바늘 같은 칼날을 따라 번개 결이 지그재그로 나아가고, 휘감긴 손잡이는 잿빛 강철로 맞췄습니다.',
      'Lightning zigzags along the needle blade, with the swept hilt matched in grey steel.',
    ],
    story: [
      '전승',
      'Lore',
      '현대 이야기 속 우루는 마법을 잘 받아들여, 그것으로 만든 무기에 주문을 담을 수 있다고 설정됩니다.',
      'In modern stories uru takes enchantment readily, so spells can be bound into weapons made of it.',
    ],
    price: 5_700_000,
  }),
  metalSword('uru', 'greatsword', {
    summary: [
      '죽어 가는 별의 불로 벼렸다는 우루 대검.',
      'An uru greatsword said to be forged in the fire of a dying star.',
    ],
    description: [
      '긴 칼날 전체에 번개 결 세 줄과 짧은 가지를 넣고, 잿빛 강철로 넓은 코등이와 둥근 끝장식을 만들었습니다.',
      'Three lightning veins with short forks run the long blade, with a broad guard and lobed pommel of grey steel.',
    ],
    story: [
      '전승',
      'Lore',
      '현대 창작에서는 우루를 벼리려면 별의 열이 필요하다고 할 만큼 녹이기 어려운 금속으로 그립니다.',
      'Modern fiction pictures uru as so hard to melt that it takes the heat of a star to forge it.',
    ],
    price: 11_600_000,
    stock: 2,
  }),
  metalSword('uru', 'curved', {
    summary: ['푸른 번개가 휜 날을 따라 흐르는 우루 도.', 'An uru sabre with blue lightning along its curve.'],
    description: [
      '크게 휜 외날을 따라 번개 결이 갈라지고, 잿빛 새부리 끝장식과 하늘빛 코등이 장식을 달았습니다.',
      'Lightning forks along the deep single-edged curve, with a grey beak pommel and sky-blue guard finials.',
    ],
    story: [
      '전승',
      'Lore',
      '북유럽 신화에서 토르의 망치는 던지면 반드시 돌아오는데, 우루라는 이름은 그런 신들의 무기를 이루는 금속으로 쓰입니다.',
      'In Norse myth Thor’s hammer always returns when thrown, and the name uru is used for the metal that such divine weapons are made of.',
    ],
    price: 6_800_000,
  }),
];
