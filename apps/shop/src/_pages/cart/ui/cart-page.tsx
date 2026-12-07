// 서버 컴포넌트에서 번역을 읽고 이번 렌더의 언어를 정합니다.
import { getTranslations, setRequestLocale } from 'next-intl/server';

// 언어 타입과 언어별 주소 메타데이터 함수입니다.
import { type AppLocale, languageAlternates } from '@/shared/i18n';

// 장바구니 내용을 그리는 클라이언트 컴포넌트입니다.
import { CartView } from './cart-view';

// 메타데이터 타입입니다.
import type { Metadata } from 'next';

// 주소의 [locale] 값입니다.
type Params = Promise<{ locale: string }>;

/**
 * 이 화면의 <title>과 언어별 주소를 만듭니다.
 */
export async function generateCartMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Meta' });
  return { title: t('cart'), alternates: languageAlternates('/cart', locale as AppLocale) };
}

/**
 * 장바구니 화면의 서버 쪽 껍데기입니다. 제목만 서버에서 그리고 내용은 CartView가 브라우저에서 그립니다(장바구니는 localStorage에 있음).
 */
export async function CartPage({ params }: { params: Params }) {
  // 주소의 언어를 꺼내 이번 렌더의 언어로 정합니다.
  const { locale } = await params;
  setRequestLocale(locale);
  // 'Cart' 묶음의 번역입니다.
  const t = await getTranslations('Cart');
  return (
    <div className="mx-auto grid max-w-[90rem] gap-8 px-4 py-12 sm:px-8">
      <h1 className="text-carved text-3xl">{t('title')}</h1>
      <CartView />
    </div>
  );
}
