// 분류·형태의 한글/영문 이름표, 검색어 정리 함수, 판매가 계산 함수, 타입들입니다.
import {
  CATEGORY_LABEL,
  CATEGORY_LABEL_EN,
  KIND_LABEL,
  KIND_LABEL_EN,
  normalizeSearchText,
  priceOf,
  type Sword,
  SWORD_KINDS,
  type SwordKind,
} from '@snb/domain';

// 정렬 방식입니다: 추천순(시드 순서), 가격 낮은순, 가격 높은순, 긴 순.
export type SwordSort = 'recommended' | 'price-asc' | 'price-desc' | 'length-desc';

/**
 * 정렬 방식 목록입니다(셀렉트의 선택지 순서). 화면에 보이는 이름은 messages의 Home.sort에 있습니다.
 */
export const SWORD_SORTS: SwordSort[] = ['recommended', 'price-asc', 'price-desc', 'length-desc'];

/**
 * 주소의 sort 값을 안전하게 읽습니다. 모르는 값이면 추천순입니다.
 * 주소(?sort=…)는 누구나 바꿀 수 있는 외부 입력이라, 목록에 있는 값인지 확인하고 씁니다.
 */
export const toSwordSort = (value: string | undefined): SwordSort =>
  SWORD_SORTS.includes(value as SwordSort) ? (value as SwordSort) : 'recommended';

/**
 * 주소의 kind(형태) 값을 안전하게 읽습니다. 모르는 값은 "거르지 않음"(undefined)으로 봅니다.
 */
export const toSwordKind = (value: string | undefined): SwordKind | undefined =>
  SWORD_KINDS.includes(value as SwordKind) ? (value as SwordKind) : undefined;

/**
 * 주소의 sale=1이면 할인 중인 도검만 봅니다.
 */
export const toSale = (value: string | undefined): boolean => value === '1';

/**
 * 한 쪽에 보여 줄 도검 수입니다.
 */
const PAGE_SIZE = 24;

/**
 * 주소의 쪽 번호(1부터)를 읽습니다. 숫자가 아니거나 1보다 작으면 1쪽입니다.
 */
export const toPage = (value: string | undefined): number => {
  // 문자열을 10진수 정수로 바꿉니다. 바꿀 수 없으면 NaN이 됩니다.
  const page = Number.parseInt(value ?? '', 10);
  // NaN·음수·0은 1쪽으로 돌립니다.
  return Number.isFinite(page) && page > 0 ? page : 1;
};

/**
 * 목록을 쪽으로 나눕니다. 쪽 번호가 마지막 쪽을 넘으면 마지막 쪽을 돌려줍니다.
 */
export function paginate<T>(items: T[], page: number, size = PAGE_SIZE) {
  // 전체 쪽수입니다. 0개여도 1쪽은 있다고 봅니다. Math.ceil은 올림입니다(25개 → 2쪽).
  const pages = Math.max(1, Math.ceil(items.length / size));
  // 쪽 번호를 1~pages 사이로 맞춥니다.
  const current = Math.min(Math.max(1, page), pages);
  // 이 쪽의 첫 항목 위치(0부터)입니다.
  const start = (current - 1) * size;
  return {
    // 이 쪽에 보여 줄 항목들입니다.
    items: items.slice(start, start + size),
    // 전체 개수입니다.
    total: items.length,
    page: current,
    pages,
    // "25–48 / 374"처럼 보여 줄 때 쓰는 시작·끝 순번(1부터)입니다.
    from: start + 1,
    to: Math.min(start + size, items.length),
  };
}

/**
 * 형태로 거르고, 이름(한글·원어·영문), 시대, 분류·형태 이름(한·영)에서 찾아 정렬합니다. 대소문자와 띄어쓰기는 가리지 않습니다.
 * 화면 언어로 바꾼 도검을 넘기면 그 언어의 시대 표기로도 찾습니다.
 * 가격 정렬과 할인 거르기는 now(ms) 시각의 판매가로 합니다.
 * 입력만으로 결과가 정해지는 "순수 함수"라서 서버·브라우저 어디서나 같고 테스트하기 쉽습니다.
 */
export function filterSwords(
  swords: Sword[],
  options: { q?: string; sort?: SwordSort; kind?: SwordKind; sale?: boolean; now?: number },
): Sword[] {
  // 검색어와 찾을 글을 같은 방식으로 정리(소문자·공백 제거 등)하는 함수입니다.
  const normalize = normalizeSearchText;
  // 정리한 검색어입니다. 없으면 빈 문자열입니다.
  const q = normalize(options.q ?? '');
  // 기준 시각입니다. 주지 않으면 지금입니다.
  const now = options.now ?? Date.now();
  // 그 시각의 판매가를 구하는 작은 함수입니다.
  const price = (sword: Sword) => priceOf(sword, now).price;
  // 1단계: 형태와 할인 여부로 거릅니다. 조건이 없으면(!options.kind) 그 조건은 통과로 봅니다.
  const byKind = swords.filter(
    (sword) => (!options.kind || sword.kind === options.kind) && (!options.sale || priceOf(sword, now).rate > 0),
  );
  // 2단계: 검색어가 있으면 여러 글 중 하나라도 검색어를 담고 있는 도검만 남깁니다.
  const matched = q
    ? byKind.filter((sword) =>
        [
          sword.name,
          sword.nameOriginal,
          sword.nameEn,
          sword.era,
          CATEGORY_LABEL[sword.category],
          CATEGORY_LABEL_EN[sword.category],
          KIND_LABEL[sword.kind],
          KIND_LABEL_EN[sword.kind],
          // some: 배열에서 하나라도 조건에 맞으면 true입니다.
        ].some((field) => normalize(field).includes(q)),
      )
    : // 검색어가 없으면 1단계 결과를 그대로 씁니다.
      byKind;

  // 3단계: 정렬합니다. sort는 원본 배열을 바꾸므로 먼저 복사합니다.
  const sorted = [...matched];
  switch (options.sort ?? 'recommended') {
    case 'price-asc':
      // 비교 함수가 음수를 돌려주면 a가 앞에 옵니다. 그래서 a - b는 오름차순입니다.
      return sorted.sort((a, b) => price(a) - price(b));
    case 'price-desc':
      // b - a는 내림차순입니다.
      return sorted.sort((a, b) => price(b) - price(a));
    case 'length-desc':
      // 전체 길이가 긴 순서입니다.
      return sorted.sort((a, b) => b.specs.totalLength - a.specs.totalLength);
    case 'recommended':
      // 추천순은 받은 순서(시드 순서) 그대로입니다.
      return sorted;
  }
}
