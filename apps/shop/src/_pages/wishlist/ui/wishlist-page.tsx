// 서버 컴포넌트에서 번역을 읽고 이번 렌더의 언어를 정합니다.
import { getTranslations, setRequestLocale } from 'next-intl/server';

// 언어 타입과 언어별 주소 메타데이터 함수입니다.
import { type AppLocale, languageAlternates } from '@/shared/i18n';

// 찜한 도검을 그리는 클라이언트 컴포넌트입니다.
import { WishlistView } from './wishlist-view';

// 메타데이터 타입입니다.
import type { Metadata } from 'next';

// 주소의 [locale] 값입니다.
type Params = Promise<{ locale: string }>;

/**
 * 이 화면의 <title>을 만듭니다. 개인 화면이라 검색 결과에서 뺍니다.
 */
export async function generateWishlistMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Meta' });
  return {
    title: t('wishlist'),
    alternates: languageAlternates('/wishlist', locale as AppLocale),
    robots: { index: false },
  };
}

/**
 * 찜 목록 화면의 서버 쪽 껍데기입니다. 찜은 브라우저에 저장돼 있어 내용은 WishlistView가 그립니다.
 */
export async function WishlistPage({ params }: { params: Params }) {
  // 주소의 언어를 꺼내 이번 렌더의 언어로 정합니다.
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('Wishlist');
  return (
    <div className="mx-auto max-w-[90rem] pb-12 pt-12">
      {/* 제목에 id를 붙여 아래 목록이 aria-labelledby로 이름을 빌려 씁니다. */}
      <h1 id="wishlist-title" className="text-carved pb-6 text-center text-3xl">
        {t('title')}
      </h1>
      <WishlistView />
    </div>
  );
}
