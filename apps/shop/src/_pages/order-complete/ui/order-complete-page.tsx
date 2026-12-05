import { getTranslations, setRequestLocale } from 'next-intl/server';

import { routing } from '@/shared/i18n';
import { ROUTE_ID_PLACEHOLDER } from '@/shared/lib';

import { OrderReceipt } from './order-receipt';

import type { Metadata } from 'next';

type Params = Promise<{ locale: string; id: string }>;

/**
 * 주문번호는 브라우저 안에서 만들어져 미리 알 수 없습니다. 정적 내보내기(STATIC_EXPORT=1)는 자리표시 화면 하나만 만들고,
 * 호스팅의 _redirects가 모든 주문 주소를 그 화면으로 보냅니다. Next 서버로 빌드하면 쓰이지 않습니다.
 */
export function generateOrderStaticParams() {
  return routing.locales.map((locale) => ({ locale, id: ROUTE_ID_PLACEHOLDER }));
}

export async function generateOrderMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Meta' });
  // 주문 확인은 사람마다 다른 화면이라 검색에 올리지 않습니다.
  return { title: t('order'), robots: { index: false } };
}

export async function OrderCompletePage({ params }: { params: Params }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  return (
    <div className="px-4 py-12 sm:px-8">
      <OrderReceipt id={decodeURIComponent(id)} />
    </div>
  );
}
