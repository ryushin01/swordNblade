// 대기 화면 경계입니다.
import { Suspense } from 'react';
// 서버에서 요청의 쿠키를 읽는 Next.js 함수입니다.
import { cookies } from 'next/headers';
// 서버가 정한 '지금'과 이번 렌더의 언어를 다루는 함수입니다.
import { getNow, setRequestLocale } from 'next-intl/server';

// 분류 목록과 타입입니다.
import { type Locale, SWORD_CATEGORIES, type SwordCategory } from '@snb/domain';
// 시드 도검입니다. 서버에서 첫 화면을 그리는 데 씁니다(브라우저 번들에는 들어가지 않음).
import { SEED_SWORDS } from '@snb/mocks';

// 목록 거르기·쪽 나누기와, 주소 값을 안전하게 읽는 함수들입니다.
import { filterSwords, localizeForLocale, paginate, toPage, toSale, toSwordKind, toSwordSort } from '@/entities/sword';
// 정적 내보내기로 빌드 중인지입니다.
import { STATIC_EXPORT } from '@/shared/config';
// 주소의 반복된 값에서 첫 값만 꺼내는 함수입니다.
import { firstParam } from '@/shared/lib';

// 3D 모델 교체 폴더(public/models/custom)에서 모델을 찾는 함수입니다.
import { findCustomSwordModel } from '../model/custom-model';
// 입장 쿠키의 이름입니다.
import { INTRO_ENTERED_COOKIE } from '../model/intro';
// 검의 회랑, 인트로 문지기, 정적 배포용 첫 화면입니다.
import { HomeBody } from './home-body';
import { IntroGate } from './intro-gate';
import { StaticHome } from './static-home';

// 타입만 가져옵니다.
import type { SwordSort } from '@/entities/sword';
import type { SwordKind } from '@snb/domain';

// 주소의 [locale] 값과 검색 조건의 타입입니다.
type Params = Promise<{ locale: string }>;
type Param = string | string[];
type SearchParams = Promise<{
  category?: Param;
  q?: Param;
  sort?: Param;
  kind?: Param;
  sale?: Param;
  page?: Param;
}>;

// 검사를 마친 조건입니다. 여기부터는 믿을 수 있는 값만 다룹니다.
interface Condition {
  category?: SwordCategory;
  q: string;
  sort: SwordSort;
  kind?: SwordKind;
  sale: boolean;
  page: number;
}

// 아무 조건도 없을 때의 기본값입니다.
const DEFAULT_CONDITION: Condition = { q: '', sort: 'recommended', sale: false, page: 1 };

/**
 * 서버에서는 시드로 지금 쪽만 먼저 그려 첫 화면과 검색 엔진에 보여 줍니다. 브라우저에서 Mock API 값으로 바뀝니다.
 * 도검 전체(수백 점)를 HTML에 실으면 수백 KB가 되므로 지금 쪽의 칸에 필요한 값만 넘깁니다.
 */
async function buildInitialView(locale: string, { category, q, sort, kind, sale, page }: Condition) {
  // 서버가 요청을 받은 시각입니다. 할인 중인지 가르는 기준입니다.
  const now = (await getNow()).getTime();
  // 분류로 거르고 → 화면 언어로 바꾸고 → 검색·정렬하고 → 지금 쪽만 자릅니다.
  const shown = paginate(
    filterSwords(
      SEED_SWORDS.filter((sword) => !category || sword.category === category).map((sword) =>
        localizeForLocale(sword, locale as Locale),
      ),
      { q, sort, kind, sale, now },
    ),
    page,
  );
  return {
    ...shown,
    // 칸에 필요한 속성만 골라 새 객체로 만듭니다. 설명·이야기 같은 긴 글은 빠집니다.
    items: shown.items.map(({ id, slug, name, nameEn, nameOriginal, price, discount, stock, art }) => ({
      id,
      slug,
      name,
      nameEn,
      nameOriginal,
      price,
      // 할인이 있을 때만 속성을 넣습니다(undefined 속성을 HTML에 싣지 않으려고).
      ...(discount ? { discount } : {}),
      stock,
      art,
    })),
  };
}

/**
 * 첫 화면의 서버 쪽입니다. 주소의 조건을 검사하고, 시드로 지금 쪽을 미리 그려 넘깁니다.
 */
export async function HomePage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  // 주소의 언어를 꺼내 이번 렌더의 언어로 정합니다.
  const { locale } = await params;
  setRequestLocale(locale);
  // 교체 폴더에 넣은 3D 모델 주소입니다. 개발 서버·서버 모드는 요청마다, 정적 내보내기는 빌드할 때 폴더를 읽습니다.
  const modelUrl = findCustomSwordModel();

  // 정적 내보내기: 검색 조건·쿠키를 서버가 읽을 수 없으므로 조건 없는 목록을 미리 그려 두고(검색 엔진·자바스크립트 전),
  // 브라우저에서 주소와 입장 쿠키를 읽어 바꿉니다(StaticHome).
  if (STATIC_EXPORT) {
    const initialView = await buildInitialView(locale, DEFAULT_CONDITION);
    return (
      // 서버 HTML에는 fallback(조건 없는 목록)이 그려집니다.
      <Suspense fallback={<HomeBody {...DEFAULT_CONDITION} initialView={initialView} />}>
        <StaticHome initialView={initialView} modelUrl={modelUrl} />
      </Suspense>
    );
  }

  // 서버 모드: 주소의 검색 조건을 읽습니다.
  const raw = await searchParams;
  // 같은 이름이 반복되면 첫 값만 씁니다.
  const query = {
    category: firstParam(raw.category),
    q: firstParam(raw.q),
    sort: firstParam(raw.sort),
    kind: firstParam(raw.kind),
    sale: firstParam(raw.sale),
    page: firstParam(raw.page),
  };
  // 주소 값은 누구나 바꿀 수 있으므로 하나씩 검사해 조건으로 만듭니다.
  const condition: Condition = {
    // 분류는 목록에 있는 값만 받습니다.
    category: SWORD_CATEGORIES.includes(query.category as SwordCategory)
      ? (query.category as SwordCategory)
      : undefined,
    // 검색어는 앞뒤 공백을 지우고 50자까지만 받습니다.
    q: (query.q ?? '').trim().slice(0, 50),
    sort: toSwordSort(query.sort),
    kind: toSwordKind(query.kind),
    sale: toSale(query.sale),
    page: toPage(query.page),
  };
  // 목록 화면입니다. 지금 쪽을 미리 계산해 넘깁니다.
  const body = <HomeBody {...condition} initialView={await buildInitialView(locale, condition)} />;

  // 조건 없이 처음 들어오면 3D 검 인트로만 보여 주고, [쇼핑몰 입장하기]를 누르면 목록으로 바뀝니다.
  // 이번 세션에 이미 입장했거나 분류·찾기·쪽을 골라 들어오면 바로 목록부터 보입니다.
  // 검색 조건이 하나도 없는지입니다.
  const bare = Object.values(raw).every((value) => value === undefined);
  // 입장 쿠키가 있는지입니다.
  const entered = (await cookies()).get(INTRO_ENTERED_COOKIE)?.value === '1';
  // 조건이 없고 입장한 적도 없을 때만 인트로로 감쌉니다.
  return bare && !entered ? <IntroGate modelUrl={modelUrl}>{body}</IntroGate> : body;
}
