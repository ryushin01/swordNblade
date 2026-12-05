import { Suspense } from 'react';
import { cookies } from 'next/headers';
import { getNow, setRequestLocale } from 'next-intl/server';

import { type Locale, SWORD_CATEGORIES, type SwordCategory } from '@snb/domain';
import { SEED_SWORDS } from '@snb/mocks';

import { filterSwords, localizeForLocale, paginate, toPage, toSale, toSwordKind, toSwordSort } from '@/entities/sword';
import { STATIC_EXPORT } from '@/shared/config';
import { firstParam } from '@/shared/lib';

import { INTRO_ENTERED_COOKIE } from '../model/intro';
import { HomeBody } from './home-body';
import { IntroGate } from './intro-gate';
import { StaticHome } from './static-home';

import type { SwordSort } from '@/entities/sword';
import type { SwordKind } from '@snb/domain';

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

interface Condition {
  category?: SwordCategory;
  q: string;
  sort: SwordSort;
  kind?: SwordKind;
  sale: boolean;
  page: number;
}

const DEFAULT_CONDITION: Condition = { q: '', sort: 'recommended', sale: false, page: 1 };

/**
 * 서버에서는 시드로 지금 쪽만 먼저 그려 첫 화면과 검색 엔진에 보여 줍니다. 브라우저에서 Mock API 값으로 바뀝니다.
 * 208점 전체를 HTML에 실으면 수백 KB가 되므로 지금 쪽의 칸에 필요한 값만 넘깁니다.
 */
async function buildInitialView(locale: string, { category, q, sort, kind, sale, page }: Condition) {
  const now = (await getNow()).getTime();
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
    items: shown.items.map(({ id, slug, name, nameEn, nameOriginal, price, discount, stock, art }) => ({
      id,
      slug,
      name,
      nameEn,
      nameOriginal,
      price,
      ...(discount ? { discount } : {}),
      stock,
      art,
    })),
  };
}

export async function HomePage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { locale } = await params;
  setRequestLocale(locale);

  // 정적 내보내기: 검색 조건·쿠키를 서버가 읽을 수 없으므로 조건 없는 목록을 미리 그려 두고(검색 엔진·자바스크립트 전),
  // 브라우저에서 주소와 입장 쿠키를 읽어 바꿉니다(StaticHome).
  if (STATIC_EXPORT) {
    const initialView = await buildInitialView(locale, DEFAULT_CONDITION);
    return (
      <Suspense fallback={<HomeBody {...DEFAULT_CONDITION} initialView={initialView} />}>
        <StaticHome initialView={initialView} />
      </Suspense>
    );
  }

  const raw = await searchParams;
  const query = {
    category: firstParam(raw.category),
    q: firstParam(raw.q),
    sort: firstParam(raw.sort),
    kind: firstParam(raw.kind),
    sale: firstParam(raw.sale),
    page: firstParam(raw.page),
  };
  const condition: Condition = {
    category: SWORD_CATEGORIES.includes(query.category as SwordCategory)
      ? (query.category as SwordCategory)
      : undefined,
    q: (query.q ?? '').trim().slice(0, 50),
    sort: toSwordSort(query.sort),
    kind: toSwordKind(query.kind),
    sale: toSale(query.sale),
    page: toPage(query.page),
  };
  const body = <HomeBody {...condition} initialView={await buildInitialView(locale, condition)} />;

  // 조건 없이 처음 들어오면 3D 검 인트로만 보여 주고, [쇼핑몰 입장하기]를 누르면 목록으로 바뀝니다.
  // 이번 세션에 이미 입장했거나 분류·찾기·쪽을 골라 들어오면 바로 목록부터 보입니다.
  const bare = Object.values(raw).every((value) => value === undefined);
  const entered = (await cookies()).get(INTRO_ENTERED_COOKIE)?.value === '1';
  return bare && !entered ? <IntroGate>{body}</IntroGate> : body;
}
