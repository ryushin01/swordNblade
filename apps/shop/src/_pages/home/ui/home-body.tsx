// 'use client': 정적 배포에서는 브라우저(StaticHome)가 조건을 읽어 이 컴포넌트를 그리므로 클라이언트 컴포넌트입니다.
'use client';

// 언어와 번역을 읽는 훅입니다.
import { useLocale, useTranslations } from 'next-intl';

// 분류 이름 함수와 타입입니다.
import { categoryLabel, type Locale, type SwordCategory } from '@snb/domain';

// 언어 경로를 붙여 주는 Link입니다.
import { Link } from '@/shared/i18n';

// 분류 링크·찾기 폼·목록입니다.
import { CategoryNav } from './category-nav';
import { SearchForm } from './search-form';
import { SwordWall, type WallView } from './sword-wall';

// 타입만 가져옵니다.
import type { SwordSort } from '@/entities/sword';
import type { SwordKind } from '@snb/domain';

// 검의 회랑이 받는 조건입니다. 모두 주소(?category=&q=&sort=&kind=&sale=&page=)에서 온 값입니다.
export interface HomeBodyProps {
  category?: SwordCategory;
  q: string;
  sort: SwordSort;
  kind?: SwordKind;
  sale: boolean;
  page: number;
  // 서버가 시드로 먼저 그린 지금 쪽입니다.
  initialView?: WallView;
}

/**
 * 검의 회랑(분류·찾기·목록)과 소개입니다.
 * 조건은 서버(검색 조건을 읽어 넘김) 또는 정적 내보내기의 브라우저(StaticHome)가 정합니다.
 */
export function HomeBody({ category, q, sort, kind, sale, page, initialView }: HomeBodyProps) {
  // 번역과 화면 언어입니다.
  const t = useTranslations('Home');
  const locale = useLocale() as Locale;
  return (
    <>
      {/* 목록 영역입니다. scroll-mt-24: 이 위치로 스크롤할 때 고정 머리글에 가리지 않게 위쪽 여유를 둡니다. */}
      <div id="collection" className="scroll-mt-24 pt-12 sm:pt-[5.625rem]">
        <div className="mx-auto grid max-w-[90rem] gap-1 px-4 pb-5 sm:px-9">
          {/* 분류를 골랐으면 작은 영문 분류 이름을 위에 붙입니다. */}
          {category ? (
            <p lang="en" className="text-[0.6875rem] text-ink-muted uppercase">
              {categoryLabel(category, 'en')}
            </p>
          ) : null}
          {/* 화면의 제목(h1)입니다. 인트로에서 입장하면 초점이 여기로 옵니다(tabIndex={-1}). */}
          <h1 id="wall-title" tabIndex={-1} className="text-xl font-medium uppercase sm:text-[1.375rem]">
            {category ? categoryLabel(category, locale) : t('title')}
          </h1>
        </div>
        {/* 분류 링크, 찾기 폼, 목록 순서입니다. */}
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
          // 목록의 이름을 제목(h1)에서 빌려 옵니다.
          labelledBy="wall-title"
        />
      </div>
      {/* 소개 구역입니다. */}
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
        {/* 연표로 가는 링크입니다. */}
        <Link
          href="/timeline"
          className="inline-flex min-h-11 items-center text-[0.8125rem] font-medium uppercase hover:opacity-70"
        >
          {t('aboutMore')}
        </Link>
      </section>
    </>
  );
}
