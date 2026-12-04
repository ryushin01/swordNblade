import { cookies } from 'next/headers';
import { getNow, getTranslations, setRequestLocale } from 'next-intl/server';

import { categoryLabel, type Locale, SWORD_CATEGORIES, type SwordCategory } from '@snb/domain';
import { SEED_SWORDS } from '@snb/mocks';

import { filterSwords, localizeForLocale, paginate, toPage, toSale, toSwordKind, toSwordSort } from '@/entities/sword';
import { Link } from '@/shared/i18n';
import { firstParam } from '@/shared/lib';

import { INTRO_ENTERED_COOKIE } from '../model/intro';
import { CategoryNav } from './category-nav';
import { IntroGate } from './intro-gate';
import { SearchForm } from './search-form';
import { SwordWall } from './sword-wall';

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

export async function HomePage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('Home');
  const raw = await searchParams;
  const query = {
    category: firstParam(raw.category),
    q: firstParam(raw.q),
    sort: firstParam(raw.sort),
    kind: firstParam(raw.kind),
    sale: firstParam(raw.sale),
    page: firstParam(raw.page),
  };
  const category = SWORD_CATEGORIES.includes(query.category as SwordCategory)
    ? (query.category as SwordCategory)
    : undefined;
  const q = (query.q ?? '').trim().slice(0, 50);
  const sort = toSwordSort(query.sort);
  const kind = toSwordKind(query.kind);
  const sale = toSale(query.sale);
  const now = (await getNow()).getTime();
  const page = toPage(query.page);
  // 서버에서는 시드로 지금 쪽만 먼저 그려 첫 화면과 검색 엔진에 보여 줍니다. 브라우저에서 Mock API 값으로 바뀝니다.
  // 208점 전체를 HTML에 실으면 수백 KB가 되므로 지금 쪽의 칸에 필요한 값만 넘깁니다.
  const shown = paginate(
    filterSwords(
      SEED_SWORDS.filter((sword) => !category || sword.category === category).map((sword) =>
        localizeForLocale(sword, locale as Locale),
      ),
      { q, sort, kind, sale, now },
    ),
    page,
  );
  const initialView = {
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

  const content = (
    <>
      <div id="collection" className="scroll-mt-24 pt-12 sm:pt-[5.625rem]">
        <div className="mx-auto grid max-w-[90rem] gap-1 px-4 pb-5 sm:px-9">
          {category ? (
            <p lang="en" className="text-[0.6875rem] text-ink-muted uppercase">
              {categoryLabel(category, 'en')}
            </p>
          ) : null}
          <h1 id="wall-title" tabIndex={-1} className="text-xl font-medium uppercase sm:text-[1.375rem]">
            {category ? categoryLabel(category, locale as Locale) : t('title')}
          </h1>
        </div>
        <CategoryNav current={category} />
        <SearchForm category={category} q={q} sort={sort} kind={kind} sale={sale} />
        <SwordWall
          category={category}
          q={q}
          sort={sort}
          kind={kind}
          sale={sale}
          page={page}
          initialView={initialView}
          labelledBy="wall-title"
        />
      </div>
      <section
        aria-labelledby="about-title"
        className="mx-auto grid max-w-[36rem] justify-items-center gap-5 px-4 pt-16 pb-24 text-center sm:pt-24 sm:pb-32"
      >
        <h2 id="about-title" className="text-xl font-medium uppercase sm:text-[1.375rem]">
          {t('aboutTitle')}
        </h2>
        <p lang="en" className="text-[0.6875rem] text-ink-muted uppercase">
          {t('eyebrow')}
        </p>
        <p className="text-base leading-[1.6] sm:text-[1.0625rem]">{t('intro')}</p>
        <Link
          href="/timeline"
          className="inline-flex min-h-11 items-center text-[0.8125rem] font-medium uppercase hover:opacity-70"
        >
          {t('aboutMore')}
        </Link>
      </section>
    </>
  );

  // 조건 없이 처음 들어오면 3D 검 인트로만 보여 주고, [쇼핑몰 입장하기]를 누르면 목록으로 바뀝니다.
  // 이번 세션에 이미 입장했거나 분류·찾기·쪽을 골라 들어오면 바로 목록부터 보입니다.
  const bare = Object.values(raw).every((value) => value === undefined);
  const entered = (await cookies()).get(INTRO_ENTERED_COOKIE)?.value === '1';
  return bare && !entered ? <IntroGate>{content}</IntroGate> : content;
}
