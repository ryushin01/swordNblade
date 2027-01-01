// 대기 화면 경계입니다.
import { Suspense } from 'react';
// 서버 컴포넌트에서 번역을 읽고 이번 렌더의 언어를 정합니다.
import { getTranslations, setRequestLocale } from 'next-intl/server';

// 언어 타입입니다.
import { type Locale } from '@snb/domain';
// 시드 도검 목록입니다. 서버 컴포넌트에서만 쓰므로 브라우저 번들에는 들어가지 않습니다.
import { SEED_SWORDS } from '@snb/mocks';

// 도검을 화면 언어로 바꾸는 함수입니다.
import { localizeForLocale } from '@/entities/sword';
// 정적 내보내기로 빌드 중인지입니다.
import { STATIC_EXPORT } from '@/shared/config';
// 언어 타입과 언어별 주소 메타데이터 함수입니다.
import { type AppLocale, languageAlternates } from '@/shared/i18n';
// 주소의 반복된 값에서 첫 값만 꺼내는 함수입니다.
import { firstParam } from '@/shared/lib';

// 정적 배포에서 주소를 브라우저에서 읽는 컴포넌트입니다.
import { CompareFromUrl } from './compare-from-url';
// 비교 화면 본체와 선택지 타입입니다.
import { CompareView, type SwordOption } from './compare-view';

// 메타데이터 타입입니다.
import type { Metadata } from 'next';

// 주소의 [locale] 값과, 검색 조건(?a=&b=&c=)의 타입입니다.
type Params = Promise<{ locale: string }>;
type Param = string | string[];
type SearchParams = Promise<{ a?: Param; b?: Param; c?: Param; mine?: Param }>;

/**
 * 이 화면의 <title>과 언어별 주소를 만듭니다.
 */
export async function generateCompareMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Meta' });
  return { title: t('compare'), alternates: languageAlternates('/compare', locale as AppLocale) };
}

/**
 * 도검 비교 화면의 서버 쪽입니다. 서버 모드에서는 고른 도검을 서버가 읽어 첫 HTML에 표까지 그려 보냅니다.
 */
export async function ComparePage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  // 주소의 언어를 꺼내 이번 렌더의 언어로 정합니다.
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('Compare');
  // 시드 도검을 화면 언어로 바꿉니다.
  const localized = SEED_SWORDS.map((sword) => localizeForLocale(sword, locale as Locale));
  // 첫 화면에는 고르기 칸에 필요한 값(주소 이름·이름·분류)과 고른 도검만 실어 보냅니다. 브라우저에서 Mock API 값으로 바뀝니다.
  // 서버에서 클라이언트 컴포넌트로 넘기는 props는 HTML에 그대로 실리므로, 필요한 속성만 골라 넘기면 페이지가 가벼워집니다.
  const options: SwordOption[] = localized.map(({ slug, name, category }) => ({ slug, name, category }));
  // 정적 내보내기에서는 서버가 검색 조건을 읽을 수 없어 고른 도검을 브라우저에서 읽습니다.
  let view;
  if (STATIC_EXPORT) {
    view = (
      // 서버 HTML에는 fallback(아무것도 고르지 않은 화면)이 그려지고, 브라우저에서 CompareFromUrl로 바뀝니다.
      <Suspense fallback={<CompareView slugs={[]} options={options} initialSwords={[]} />}>
        <CompareFromUrl options={options} />
      </Suspense>
    );
  } else {
    // 서버 모드: 검색 조건을 서버에서 읽습니다.
    const { a, b, c, mine } = await searchParams;
    // 반복된 값은 첫 값만 쓰고, 빈 값과 중복을 없앱니다.
    const slugs = [...new Set([a, b, c].map(firstParam).filter((slug): slug is string => Boolean(slug)))];
    // 고른 도검만 추려 첫 화면에 실어 보냅니다.
    const initialSwords = localized.filter((sword) => slugs.includes(sword.slug));
    view = <CompareView slugs={slugs} options={options} initialSwords={initialSwords} mine={firstParam(mine)} />;
  }
  return (
    <div className="mx-auto grid w-full max-w-5xl gap-8 px-4 py-12 sm:px-8">
      <div className="grid justify-items-center gap-3 text-center">
        {/* 화면의 제목(h1)과 안내 글입니다. */}
        <h1 className="text-carved text-3xl">{t('title')}</h1>
        <p className="text-ink-muted">{t('intro')}</p>
      </div>
      {/* 위에서 정한 비교 화면입니다. JSX도 값이라 변수에 담아 둘 수 있습니다. */}
      {view}
    </div>
  );
}
