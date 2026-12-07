// 목록 항목과 그 조각의 타입입니다.
import type { CatalogEntry, Pair, StoryRow } from './build';
// 도메인 타입입니다.
import type { CountryCode, SwordArt, SwordKind } from '@snb/domain';

// 모든 게임·작품 속 검의 설명 끝에 붙이는 안내 문구입니다(한국어·영어).
const NOTE_KO =
  '원작의 검을 본뜬 비공식 팬 재현품입니다. 원작의 이름과 디자인에 대한 권리는 각 권리자에게 있으며, 이 쇼핑몰은 권리자와 관계가 없습니다. 날은 세우지 않았습니다.';
const NOTE_EN =
  'An unofficial fan replica of the sword from the original work. All rights to its name and design belong to their respective owners, who are not affiliated with this shop. No edge.';
// 재료를 따로 적지 않았을 때 쓰는 기본 재료입니다.
const MATERIAL: Pair = [
  '스테인리스강(날 없음), 도금 황동, 유리 보석',
  'Stainless steel (unsharpened), plated brass, glass gems',
];
// 다른 파일이 재료 문구를 조합할 때 쓰는 조각입니다.
export const STEEL_BLUNT = '스테인리스강(날 없음)';
export const STEEL_BLUNT_EN = 'Stainless steel (unsharpened)';

// 게임·작품 속 검 한 점을 적는 형식입니다. CatalogEntry보다 적을 것이 적습니다(분류·날 종류 등은 자동).
export interface FictionSpec {
  slug: string;
  // [원작 한국어 표기, 원작 원어 표기, 영어 표기]
  name: readonly [ko: string, original: string, en: string];
  kind?: SwordKind;
  // 만들어 보내는 곳입니다. 기본은 이 쇼핑몰의 공방(대한민국)입니다.
  origin?: CountryCode;
  // [작품 · 처음 나온 해] 한국어·영어입니다. 시대 칸에 보입니다.
  work: Pair;
  summary: Pair;
  // 팬 재현품 안내 문구는 자동으로 붙습니다.
  description: Pair;
  // 원작 속 이야기입니다.
  story: StoryRow;
  // 더 적을 이야기입니다(제작 뒷이야기 등).
  extraStories?: readonly StoryRow[];
  specs: readonly [blade: number, total: number, weight: number];
  price: number;
  stock?: number;
  material?: Pair;
  art: SwordArt;
}

/**
 * 게임·작품 속 검(나무위키 「가공의 도검」)을 적는 도우미입니다. 작품별 파일(fiction*.ts)이 함께 씁니다.
 * 분류는 fiction, 날은 무딤, 설명 끝에 비공식 팬 재현품 안내를 붙입니다.
 */
export function fiction(spec: FictionSpec): CatalogEntry {
  return {
    slug: spec.slug,
    name: spec.name,
    category: 'fiction',
    // 적지 않은 값은 기본값으로 채웁니다(`??`는 값이 null·undefined일 때만 오른쪽을 씁니다).
    kind: spec.kind ?? 'straight',
    origin: spec.origin ?? 'KR',
    era: spec.work,
    summary: spec.summary,
    description: [`${spec.description[0]} ${NOTE_KO}`, `${spec.description[1]} ${NOTE_EN}`],
    material: spec.material ?? MATERIAL,
    stories: [spec.story, ...(spec.extraStories ?? [])],
    specs: spec.specs,
    edge: 'blunt',
    price: spec.price,
    stock: spec.stock ?? 1,
    art: spec.art,
  };
}
