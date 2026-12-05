'use client';

import { useLocale, useTranslations } from 'next-intl';

import { categoryLabel, type Locale, type SwordCategory } from '@snb/domain';

import { Link } from '@/shared/i18n';

import { CategoryNav } from './category-nav';
import { SearchForm } from './search-form';
import { SwordWall, type WallView } from './sword-wall';

import type { SwordSort } from '@/entities/sword';
import type { SwordKind } from '@snb/domain';

export interface HomeBodyProps {
  category?: SwordCategory;
  q: string;
  sort: SwordSort;
  kind?: SwordKind;
  sale: boolean;
  page: number;
  initialView?: WallView;
}

/** 검의 회랑(분류·찾기·목록)과 소개. 조건은 서버(검색 조건을 읽어 넘김) 또는 정적 내보내기의 브라우저(StaticHome)가 정합니다. */
export function HomeBody({ category, q, sort, kind, sale, page, initialView }: HomeBodyProps) {
  const t = useTranslations('Home');
  const locale = useLocale() as Locale;
  return (
    <>
      <div id="collection" className="scroll-mt-24 pt-12 sm:pt-[5.625rem]">
        <div className="mx-auto grid max-w-[90rem] gap-1 px-4 pb-5 sm:px-9">
          {category ? (
            <p lang="en" className="text-[0.6875rem] text-ink-muted uppercase">
              {categoryLabel(category, 'en')}
            </p>
          ) : null}
          <h1 id="wall-title" tabIndex={-1} className="text-xl font-medium uppercase sm:text-[1.375rem]">
            {category ? categoryLabel(category, locale) : t('title')}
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
}
