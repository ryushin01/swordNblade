// 도검과 그 부분들의 도메인 타입입니다.
import type { CountryCode, EdgeKind, Sword, SwordArt, SwordCategory, SwordDiscount, SwordKind } from '@snb/domain';

/**
 * [한국어, 영어] 한 쌍입니다. readonly 튜플이라 순서와 개수가 고정됩니다.
 */
export type Pair = readonly [ko: string, en: string];

/**
 * [언제(한국어), 언제(영어), 이야기(한국어), 이야기(영어)]
 */
export type StoryRow = readonly [whenKo: string, whenEn: string, ko: string, en: string];

/**
 * 도검 목록을 짧게 적는 형식입니다. 한국어와 영어를 한 줄에 나란히 적고, buildCatalog가 Sword로 바꿉니다.
 * id는 slug에서 만들어(`sw-<slug>`) 순서를 바꿔도 저장된 데이터와 어긋나지 않습니다.
 */
export interface CatalogEntry {
  slug: string;
  // [한국어 이름, 원어 표기, 영어 이름]
  name: readonly [ko: string, original: string, en: string];
  category: SwordCategory;
  kind: SwordKind;
  origin: CountryCode;
  era: Pair;
  summary: Pair;
  description: Pair;
  material: Pair;
  stories: readonly StoryRow[];
  // [칼날 길이 mm, 전체 길이 mm, 무게 g]
  specs: readonly [blade: number, total: number, weight: number];
  edge: EdgeKind;
  price: number;
  // 시드에 넣는 기간 할인입니다.
  discount?: SwordDiscount;
  stock: number;
  art: SwordArt;
}

/**
 * 짧게 적은 목록을 Sword 배열로 펼칩니다. 한국어는 본문에, 영어는 translations.en에 넣습니다.
 */
export function buildCatalog(entries: readonly CatalogEntry[]): Sword[] {
  return entries.map((entry) => {
    // 튜플을 이름 있는 변수로 풉니다(구조 분해).
    const [name, nameOriginal, nameEn] = entry.name;
    const [bladeLength, totalLength, weight] = entry.specs;
    return {
      id: `sw-${entry.slug}`,
      slug: entry.slug,
      name,
      nameOriginal,
      nameEn,
      category: entry.category,
      kind: entry.kind,
      origin: entry.origin,
      era: entry.era[0],
      summary: entry.summary[0],
      description: entry.description[0],
      // 이야기 줄에서 한국어 칸(0번·2번)만 고릅니다. 쉼표만 둔 자리는 "이 칸은 건너뛴다"는 뜻입니다.
      stories: entry.stories.map(([when, , text]) => ({ when, text })),
      specs: { bladeLength, totalLength, weight, material: entry.material[0], edge: entry.edge },
      price: entry.price,
      // 할인이 있을 때만 속성을 넣습니다.
      ...(entry.discount ? { discount: entry.discount } : {}),
      stock: entry.stock,
      art: entry.art,
      translations: {
        en: {
          era: entry.era[1],
          summary: entry.summary[1],
          description: entry.description[1],
          material: entry.material[1],
          // 영어 칸(1번·3번)만 고릅니다.
          stories: entry.stories.map(([, when, , text]) => ({ when, text })),
        },
      },
    };
  });
}
