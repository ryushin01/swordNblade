// 목록을 Sword로 바꾸는 함수와 항목 타입입니다.
import { buildCatalog, type CatalogEntry } from './build';
// 분류·작품별로 나눠 적은 도검 목록들입니다. 파일 하나가 너무 길어지지 않게 나눴습니다.
import { DAGGER_ENTRIES } from './daggers';
import { EAST_ENTRIES } from './east';
import { FANTASY_ENTRIES } from './fantasy';
import { FICTION_ENTRIES } from './fiction';
import { FATE_ENTRIES } from './fiction-fate';
import { WORKS_ENTRIES } from './fiction-works';
import { WORKS2_ENTRIES } from './fiction-works-2';
import { WORKS3_ENTRIES } from './fiction-works-3';
import { WORKS4_ENTRIES } from './fiction-works-4';
import { GAME_ORIGIN_ENTRIES } from './game-origins';
import { GREATSWORD_ENTRIES } from './greatswords';
import { HISTORY_V20_ENTRIES } from './history-v20';
import { LEGEND_A } from './legend-a';
import { LEGEND_B } from './legend-b';
import { LEGEND_C } from './legend-c';
import { METAL_ENTRIES } from './metals';
import { MIDDLE_ENTRIES } from './middle';
import { TRAINING_ENTRIES } from './training';
import { WEST_ENTRIES } from './west';

// 도검 분류의 타입입니다.
import type { SwordCategory } from '@snb/domain';

/**
 * 1.1.0(시드 버전 11)에 더한 역사 도검입니다: 단검·대검 보충과 게임 속 검의 실제 원형.
 */
const V11_HISTORICAL: readonly CatalogEntry[] = [...DAGGER_ENTRIES, ...GREATSWORD_ENTRIES, ...GAME_ORIGIN_ENTRIES];
// 그중 한 분류의 것만 고릅니다.
const addedIn = (category: SwordCategory) => V11_HISTORICAL.filter((entry) => entry.category === category);
/**
 * 1.16.0(시드 버전 20)에 더한 역사 도검·신화의 검을 분류 묶음 뒤에 두려고 분류별로 고릅니다.
 */
const addedInV20 = (category: SwordCategory) => HISTORY_V20_ENTRIES.filter((entry) => entry.category === category);

/**
 * 시드 16점 뒤에 더하는 도검 목록입니다(역사 도검 111점, 신화·전설 107점, 판타지 창작 12점, 게임·작품 속 검 10점).
 * 나무위키 「고대~근세기 무기」「전설의 무기」의 도검류 목록을 바탕으로, 이미 있는 16점과 겹치는 것은 뺐습니다.
 * 1.1.0에 더한 역사 도검은 같은 지역 묶음 뒤에, 판타지 창작과 게임·작품 속 검(1.2.0)은 맨 뒤에 둡니다('추천' 정렬이 이 순서).
 * 1.16.0에 더한 칠지도 등은 같은 분류 묶음 뒤에, 전설 금속 35점은 신화·전설 뒤에 둡니다.
 */
export const CATALOG_SWORDS = buildCatalog([
  ...EAST_ENTRIES,
  ...addedIn('east'),
  ...addedInV20('east'),
  ...MIDDLE_ENTRIES,
  ...addedIn('middle'),
  ...addedInV20('middle'),
  ...addedIn('americas'),
  ...WEST_ENTRIES,
  ...addedIn('west'),
  ...TRAINING_ENTRIES,
  ...LEGEND_A,
  ...LEGEND_B,
  ...LEGEND_C,
  ...addedInV20('legend'),
  ...METAL_ENTRIES,
  ...FANTASY_ENTRIES,
  ...FICTION_ENTRIES,
  ...FATE_ENTRIES,
  ...WORKS_ENTRIES,
  ...WORKS2_ENTRIES,
  ...WORKS3_ENTRIES,
  ...WORKS4_ENTRIES,
]);

// 아래부터는 "어느 시드 버전에 들어온 도검인지"를 id 목록으로 내보냅니다. Set은 "들어 있는지"를 빨리 확인하는 자료구조입니다.
const V11_SLUGS = new Set([...V11_HISTORICAL, ...FANTASY_ENTRIES].map((entry) => entry.slug));

/**
 * 시드 버전 11에 들어온 도검 id입니다(시드 순서). 예전 데이터를 옮길 때 이 도검들을 뒤에 더합니다.
 */
export const CATALOG_V11_IDS: readonly string[] = CATALOG_SWORDS.filter((sword) => V11_SLUGS.has(sword.slug)).map(
  (sword) => sword.id,
);

const V12_SLUGS = new Set(FICTION_ENTRIES.map((entry) => entry.slug));

/**
 * 시드 버전 12에 들어온 도검 id입니다(게임·작품 속 검, 시드 순서).
 */
export const CATALOG_V12_IDS: readonly string[] = CATALOG_SWORDS.filter((sword) => V12_SLUGS.has(sword.slug)).map(
  (sword) => sword.id,
);

const V13_SLUGS = new Set([...FATE_ENTRIES, ...WORKS_ENTRIES].map((entry) => entry.slug));

/**
 * 시드 버전 13에 들어온 도검 id입니다(Fate 시리즈와 다른 작품의 검 1차, 시드 순서).
 */
export const CATALOG_V13_IDS: readonly string[] = CATALOG_SWORDS.filter((sword) => V13_SLUGS.has(sword.slug)).map(
  (sword) => sword.id,
);

const V14_SLUGS = new Set(WORKS2_ENTRIES.map((entry) => entry.slug));

/**
 * 시드 버전 14에 들어온 도검 id입니다(「가공의 도검」 3단계 1차, 시드 순서).
 */
export const CATALOG_V14_IDS: readonly string[] = CATALOG_SWORDS.filter((sword) => V14_SLUGS.has(sword.slug)).map(
  (sword) => sword.id,
);

const V15_SLUGS = new Set(WORKS3_ENTRIES.map((entry) => entry.slug));

/**
 * 시드 버전 15에 들어온 도검 id입니다(「가공의 도검」 3단계 2차, 사용자가 고른 목록과 봉뢰검, 시드 순서).
 */
export const CATALOG_V15_IDS: readonly string[] = CATALOG_SWORDS.filter((sword) => V15_SLUGS.has(sword.slug)).map(
  (sword) => sword.id,
);

const V18_SLUGS = new Set(WORKS4_ENTRIES.map((entry) => entry.slug));

/**
 * 시드 버전 18에 들어온 도검 id입니다(생김새를 확인하지 못해 미뤘던 검 5점, 시드 순서).
 */
export const CATALOG_V18_IDS: readonly string[] = CATALOG_SWORDS.filter((sword) => V18_SLUGS.has(sword.slug)).map(
  (sword) => sword.id,
);

const V20_SLUGS = new Set([...HISTORY_V20_ENTRIES, ...METAL_ENTRIES].map((entry) => entry.slug));

/**
 * 시드 버전 20에 들어온 도검 id입니다(전설 금속 35점과 칠지도 등 5점, 시드 순서).
 */
export const CATALOG_V20_IDS: readonly string[] = CATALOG_SWORDS.filter((sword) => V20_SLUGS.has(sword.slug)).map(
  (sword) => sword.id,
);
