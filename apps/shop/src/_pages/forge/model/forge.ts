// 대장간의 규칙을 모은 파일입니다: 고를 수 있는 부품, 주소(?뒤 값)와의 변환, 부조 그림으로 바꾸기, 무게·균형 계산, 닮은 도검 찾기.
import { isHistorical, type Sword, type SwordArt } from '@snb/domain';
import { bladeWidthAt, hiltLayout } from '@snb/sword-art';

/** 칼날 모양마다 부조에 넘길 기본 값입니다. 휘어짐은 사용자가 고르는 모양에서만 씁니다. */
const BLADE_SHAPES = {
  straight: { edge: 'double', tip: 'spear' },
  leaf: { edge: 'double', tip: 'spear', bulge: 0.35 },
  thrust: { edge: 'double', tip: 'needle' },
  flame: { edge: 'double', tip: 'spear', wave: 7 },
  back: { edge: 'single', tip: 'clip' },
  curved: { edge: 'single', tip: 'kissaki' },
  broad: { edge: 'single', tip: 'clip', flare: 1.45 },
} satisfies Record<string, Pick<SwordArt['blade'], 'edge' | 'tip' | 'bulge' | 'wave' | 'flare'>>;

export type BladeShape = keyof typeof BLADE_SHAPES;
export const SHAPES = ['straight', 'leaf', 'thrust', 'flame', 'back', 'curved', 'broad'] as const;
/** 휘어짐을 고를 수 있는 모양입니다. 나머지는 곧게 둡니다. */
export const canCurve = (shape: BladeShape): boolean => BLADE_SHAPES[shape].edge === 'single';

/** 칼날 재질과 밀도(g/㎤)입니다. 뒤의 셋은 전설 속 금속이라 밀도를 지어냈습니다(화면에도 적음). */
const DENSITY = {
  steel: 7.85,
  damascus: 7.85,
  bronze: 8.7,
  meteoric: 7.9,
  wood: 0.75,
  mithril: 4.5,
  orichalcum: 8.5,
  adamantite: 11,
} as const;
export type ForgeMaterial = keyof typeof DENSITY;
export const MATERIALS = [
  'steel',
  'damascus',
  'bronze',
  'meteoric',
  'wood',
  'mithril',
  'orichalcum',
  'adamantite',
] as const;
const LEGENDARY: readonly ForgeMaterial[] = ['mithril', 'orichalcum', 'adamantite'];
/** 밀도를 지어낸 전설 금속인지입니다. */
export const isLegendary = (material: ForgeMaterial): boolean => LEGENDARY.includes(material);

export const MARKS = ['none', 'fuller', 'ridge', 'hamon', 'runes', 'stars', 'inlay'] as const;
export const GUARDS = ['cross', 'disc', 'jian', 'cup', 'swept', 'dguard', 'none'] as const;
export const WRAPS = ['leather', 'diamond', 'cord', 'wire', 'helix', 'plain'] as const;
export const POMMELS = ['wheel', 'lobed', 'ball', 'gem', 'ring', 'cap', 'none'] as const;

/** 쇠붙이(코등이·끝장식) 색입니다. */
export const METALS = { iron: '#3a3532', silver: '#9a9a96', brass: '#a8823a', copper: '#b8734f' } as const;
/** 손잡이·보석·술의 색입니다. */
export const DYES = {
  brown: '#4a2e1c',
  black: '#232021',
  red: '#8f1f1a',
  navy: '#1f3556',
  green: '#2d5a43',
  ivory: '#d8cdb4',
} as const;

const METAL_KEYS = ['iron', 'silver', 'brass', 'copper'] as const satisfies ReadonlyArray<keyof typeof METALS>;
const DYE_KEYS = ['brown', 'black', 'red', 'navy', 'green', 'ivory'] as const satisfies ReadonlyArray<
  keyof typeof DYES
>;
const TASSELS = ['none', ...DYE_KEYS] as const;
export const CHOICES = {
  shape: SHAPES,
  material: MATERIALS,
  mark: MARKS,
  guard: GUARDS,
  metal: METAL_KEYS,
  wrap: WRAPS,
  dye: DYE_KEYS,
  pommel: POMMELS,
  tassel: TASSELS,
} as const;

/** 숫자로 고르는 값의 범위(mm)입니다. */
export const RANGES = {
  length: { min: 300, max: 1200, step: 10 },
  width: { min: 18, max: 70, step: 1 },
  curve: { min: 0, max: 60, step: 5 },
  thickness: { min: 3, max: 9, step: 0.5 },
  grip: { min: 80, max: 320, step: 10 },
} as const;

export type RangeKey = keyof typeof RANGES;
export type ChoiceKey = keyof typeof CHOICES;
/** 대장간에서 고른 설계 하나입니다. */
export type ForgeDesign = { [K in ChoiceKey]: (typeof CHOICES)[K][number] } & Record<RangeKey, number> & {
    name: string;
  };

/** 검 이름의 최대 글자 수입니다. */
export const NAME_MAX = 20;

/** 처음 보여 줄 설계입니다. */
export const DEFAULT_DESIGN: ForgeDesign = {
  name: '',
  shape: 'straight',
  length: 780,
  width: 48,
  curve: 0,
  thickness: 5.5,
  material: 'steel',
  mark: 'fuller',
  guard: 'cross',
  metal: 'iron',
  grip: 110,
  wrap: 'leather',
  dye: 'brown',
  pommel: 'wheel',
  tassel: 'none',
};

/** 밑그림입니다. 눌러 시작점으로 삼습니다. */
export const PRESETS = {
  knight: DEFAULT_DESIGN,
  katana: {
    ...DEFAULT_DESIGN,
    shape: 'curved',
    length: 710,
    width: 32,
    curve: 20,
    thickness: 7,
    mark: 'hamon',
    guard: 'disc',
    grip: 250,
    wrap: 'diamond',
    dye: 'navy',
    pommel: 'cap',
  },
  duelist: {
    ...DEFAULT_DESIGN,
    shape: 'thrust',
    length: 1020,
    width: 24,
    mark: 'ridge',
    guard: 'swept',
    metal: 'silver',
    grip: 90,
    wrap: 'wire',
    dye: 'ivory',
    pommel: 'ball',
  },
  ceremony: {
    ...DEFAULT_DESIGN,
    length: 640,
    width: 42,
    mark: 'stars',
    guard: 'jian',
    metal: 'brass',
    grip: 150,
    wrap: 'plain',
    dye: 'black',
    pommel: 'lobed',
    tassel: 'red',
  },
  giant: {
    ...DEFAULT_DESIGN,
    shape: 'flame',
    length: 1180,
    width: 52,
    thickness: 8,
    mark: 'none',
    grip: 320,
    dye: 'black',
    pommel: 'ball',
  },
} as const satisfies Record<string, ForgeDesign>;
export const PRESET_KEYS = ['knight', 'katana', 'duelist', 'ceremony', 'giant'] as const satisfies ReadonlyArray<
  keyof typeof PRESETS
>;

/** 물결무늬(하몬)는 날이 한쪽인 칼에만 생깁니다. */
export const allowsMark = (shape: BladeShape, mark: ForgeDesign['mark']): boolean =>
  mark !== 'hamon' || BLADE_SHAPES[shape].edge === 'single';

/** 함께 쓸 수 없는 값을 정리합니다: 곧은 모양의 휘어짐, 양날의 물결무늬. */
export function tidy(design: ForgeDesign): ForgeDesign {
  return {
    ...design,
    curve: canCurve(design.shape) ? design.curve : 0,
    mark: allowsMark(design.shape, design.mark) ? design.mark : 'none',
  };
}

/** 목록에 있는 값이면 그대로, 아니면 기본값을 돌려줍니다(주소는 누구나 고칠 수 있으므로). */
const pick = <T extends string>(list: readonly T[], value: string | null, fallback: T): T =>
  list.find((item) => item === value) ?? fallback;

/** 숫자를 범위 안으로 맞춥니다. 숫자가 아니면 기본값입니다. */
function readRange(key: RangeKey, value: string | null): number {
  const number = Number(value);
  if (value === null || value === '' || !Number.isFinite(number)) return DEFAULT_DESIGN[key];
  const { min, max, step } = RANGES[key];
  return Math.min(max, Math.max(min, Math.round(number / step) * step));
}

/** 주소의 ?뒤 값을 설계로 바꿉니다. */
export function parseDesign(params: Pick<URLSearchParams, 'get'>): ForgeDesign {
  const d = DEFAULT_DESIGN;
  return tidy({
    name: (params.get('name') ?? '').trim().slice(0, NAME_MAX),
    shape: pick(CHOICES.shape, params.get('shape'), d.shape),
    material: pick(CHOICES.material, params.get('material'), d.material),
    mark: pick(CHOICES.mark, params.get('mark'), d.mark),
    guard: pick(CHOICES.guard, params.get('guard'), d.guard),
    metal: pick(CHOICES.metal, params.get('metal'), d.metal),
    wrap: pick(CHOICES.wrap, params.get('wrap'), d.wrap),
    dye: pick(CHOICES.dye, params.get('dye'), d.dye),
    pommel: pick(CHOICES.pommel, params.get('pommel'), d.pommel),
    tassel: pick(CHOICES.tassel, params.get('tassel'), d.tassel),
    length: readRange('length', params.get('length')),
    width: readRange('width', params.get('width')),
    curve: readRange('curve', params.get('curve')),
    thickness: readRange('thickness', params.get('thickness')),
    grip: readRange('grip', params.get('grip')),
  });
}

/** 설계를 주소에 넣을 값으로 바꿉니다. 이름이 비면 뺍니다. */
export function designQuery(design: ForgeDesign): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(design)) if (value !== '') params.set(key, String(value));
  return params.toString();
}

/** 코등이 종류마다 너비(mm)와 무게(g)입니다. 무게는 실제 유물의 흔한 값에 맞춘 어림입니다. */
const GUARD_SPEC = {
  cross: [190, 170],
  disc: [78, 130],
  jian: [84, 120],
  cup: [110, 260],
  swept: [150, 240],
  dguard: [110, 190],
  none: [0, 0],
} as const satisfies Record<ForgeDesign['guard'], readonly [width: number, weight: number]>;

/** 끝장식 종류마다 무게(g)입니다. 한손검 기준이고, 긴 손잡이에는 더 무거운 것을 답니다(measure). */
const POMMEL_WEIGHT = {
  wheel: 260,
  lobed: 200,
  ball: 220,
  gem: 180,
  ring: 90,
  cap: 40,
  none: 0,
} as const satisfies Record<ForgeDesign['pommel'], number>;

/** 설계를 부조 그림의 값으로 바꿉니다. */
export function designArt(input: ForgeDesign): SwordArt {
  const design = tidy(input);
  const metal = METALS[design.metal];
  const dye = DYES[design.dye];
  const { mark } = design;
  return {
    blade: {
      ...BLADE_SHAPES[design.shape],
      length: design.length,
      width: design.width,
      curve: design.curve,
      material: design.material,
      fuller: mark === 'fuller',
      ridge: mark === 'ridge',
      hamon: mark === 'hamon',
      ...(mark === 'runes' || mark === 'stars' || mark === 'inlay' ? { inscription: mark } : {}),
    },
    // 둥근 코등이(쓰바)를 쓰는 칼에는 칼날 밑동의 고리를 함께 답니다.
    ...(design.guard === 'disc' ? { collar: { color: METALS.brass } } : {}),
    guard: { type: design.guard, width: GUARD_SPEC[design.guard][0], color: metal },
    grip: {
      length: design.grip,
      // 마름모로 감은 손잡이는 밝은 가오리 가죽 위에 끈을 감은 모양입니다.
      color: design.wrap === 'diamond' ? DYES.ivory : dye,
      wrap: design.wrap,
      wrapColor: design.wrap === 'wire' ? metal : dye,
    },
    pommel: {
      type: design.pommel,
      color: metal,
      ...(design.pommel === 'gem' ? { gem: dye } : {}),
    },
    ...(design.tassel === 'none' ? {} : { tassel: DYES[design.tassel] }),
  };
}

/** 칼날 단면이 직사각형을 채우는 비율입니다(마름모·볼록 렌즈꼴의 어림). */
const SECTION_FILL = 0.62;
/** 홈을 파면 줄어드는 칼날 무게의 비율입니다. */
const FULLER_CUT = 0.1;
/** 손잡이 1mm의 무게(g)입니다. 나무와 그 속의 쇠(슴베)를 더한 어림입니다. */
const GRIP_WEIGHT_PER_MM = 1.05;
/** 적분할 때 칼날을 나누는 조각 수입니다. */
const SLICES = 80;

export interface Measure {
  /** 전체 길이(mm) */
  total: number;
  /** 무게(g), 10g 단위 */
  weight: number;
  /** 코등이에서 칼끝 쪽으로 잰 무게 중심(mm). 음수면 손잡이 안쪽입니다. */
  balance: number;
  hands: 'one' | 'hybrid' | 'two';
  feel: 'nimble' | 'even' | 'heavy';
}

/**
 * 무게와 균형점을 어림합니다. 칼날을 얇게 썰어 무게와 자리를 더하고(적분), 코등이·손잡이·끝장식을 지렛대처럼 얹습니다.
 */
export function measure(input: ForgeDesign): Measure {
  const design = tidy(input);
  const art = designArt(design);
  const layout = hiltLayout(art);
  // 밀도 g/㎤을 g/㎣로 바꾸고, 단면과 홈을 반영합니다.
  const perVolume = (DENSITY[design.material] / 1000) * SECTION_FILL * (design.mark === 'fuller' ? 1 - FULLER_CUT : 1);
  let weight = 0;
  let moment = 0;
  const slice = design.length / SLICES;
  for (let index = 0; index < SLICES; index += 1) {
    const t = (index + 0.5) / SLICES;
    // 두께도 칼끝으로 갈수록 얇아집니다(밑동의 55%까지). 마지막 6%는 칼끝이라 너비가 줄어듭니다.
    const thickness = design.thickness * (1 - 0.45 * t);
    const point = t > 0.94 ? (1 - t) / 0.06 : 1;
    const mass = bladeWidthAt(art, t) * point * thickness * slice * perVolume;
    weight += mass;
    moment += mass * t * design.length;
  }
  const guard = GUARD_SPEC[design.guard][1];
  const grip = design.grip * GRIP_WEIGHT_PER_MM;
  // 손잡이가 길면(두 손) 끝장식도 그만큼 무거워집니다.
  const pommel = POMMEL_WEIGHT[design.pommel] * Math.max(1, design.grip / 160);
  weight += guard + grip + pommel;
  moment -= guard * (layout.guardThickness / 2);
  moment -= grip * ((layout.gripStart + layout.gripEnd) / 2);
  moment -= pommel * ((layout.gripEnd + layout.pommelEnd) / 2);
  const balance = Math.round(moment / weight);
  return {
    total: design.length + Math.round(layout.pommelEnd),
    weight: Math.round(weight / 10) * 10,
    balance,
    hands: design.grip < 140 ? 'one' : design.grip < 210 ? 'hybrid' : 'two',
    // 균형점이 손에 가까우면 칼끝이 빨리 돌고, 멀면 베는 힘이 실립니다.
    feel: balance < 80 ? 'nimble' : balance <= 150 ? 'even' : 'heavy',
  };
}

/** 설계와 생김새가 가장 가까운 역사 도검을 찾습니다. 길이·너비·휘어짐·손잡이·날 모양의 차이를 더해 가장 작은 것입니다. */
export function nearestSword(input: ForgeDesign, swords: Sword[]): Sword | undefined {
  const { blade, grip } = designArt(input);
  const distance = ({ art }: Sword) =>
    Math.abs(art.blade.length - blade.length) / 250 +
    Math.abs(art.blade.width - blade.width) / 15 +
    Math.abs(art.blade.curve - blade.curve) / 25 +
    Math.abs(art.grip.length - grip.length) / 90 +
    (art.blade.edge === blade.edge ? 0 : 1) +
    (art.blade.tip === blade.tip ? 0 : 0.6) +
    (Boolean(art.blade.wave) === Boolean(blade.wave) ? 0 : 1.5);
  return swords
    .filter((sword) => isHistorical(sword.category) && sword.kind !== 'training')
    .toSorted((a, b) => distance(a) - distance(b))[0];
}
