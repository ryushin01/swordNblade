// 서버 컴포넌트에서 번역을 읽고 이번 렌더의 언어를 정합니다.
import { getTranslations, setRequestLocale } from 'next-intl/server';

// 언어 타입과 언어별 주소 메타데이터 함수입니다.
import { type AppLocale, languageAlternates } from '@/shared/i18n';

// 주문 조회 폼입니다.
import { OrderLookupForm } from './order-lookup-form';

// 메타데이터 타입입니다.
import type { Metadata } from 'next';

// 주소의 [locale] 값입니다.
type Params = Promise<{ locale: string }>;

/**
 * 이 화면의 <title>과 언어별 주소를 만듭니다.
 */
export async function generateOrderLookupMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Meta' });
  // 사람마다 다른 결과를 보여 주는 화면이라 검색에 올리지 않습니다.
  return {
    title: t('orderLookup'),
    alternates: languageAlternates('/orders/lookup', locale as AppLocale),
    robots: { index: false },
  };
}

/**
 * 비회원 주문 조회 화면입니다: 주문번호와 주문할 때 쓴 이메일로 주문 확인을 엽니다.
 */
export async function OrderLookupPage({ params }: { params: Params }) {
  // 주소의 언어를 꺼내 이번 렌더의 언어로 정합니다.
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('Lookup');
  return (
    <div className="mx-auto grid w-full max-w-md gap-6 px-4 py-12">
      {/* 화면의 제목과 안내 글입니다. */}
      <h1 className="text-carved text-center text-3xl">{t('title')}</h1>
      <p className="text-center text-ink-muted">{t('intro')}</p>
      <OrderLookupForm />
    </div>
  );
}
