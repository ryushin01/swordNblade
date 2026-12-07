// 서버 컴포넌트에서 번역을 읽고 이번 렌더의 언어를 정합니다.
import { getTranslations, setRequestLocale } from 'next-intl/server';

// 지원 언어 목록입니다.
import { routing } from '@/shared/i18n';
// 정적 배포에서 번호 자리에 넣는 자리표시 글자입니다.
import { ROUTE_ID_PLACEHOLDER } from '@/shared/lib';

// 주문 내용을 그리는 클라이언트 컴포넌트입니다.
import { OrderReceipt } from './order-receipt';

// 메타데이터 타입입니다.
import type { Metadata } from 'next';

// 주소의 [locale]과 [id] 값입니다.
type Params = Promise<{ locale: string; id: string }>;

/**
 * 주문번호는 브라우저 안에서 만들어져 미리 알 수 없습니다. 정적 내보내기(STATIC_EXPORT=1)는 자리표시 화면 하나만 만들고,
 * 호스팅의 _redirects가 모든 주문 주소를 그 화면으로 보냅니다. Next 서버로 빌드하면 쓰이지 않습니다.
 */
export function generateOrderStaticParams() {
  return routing.locales.map((locale) => ({ locale, id: ROUTE_ID_PLACEHOLDER }));
}

/**
 * 이 화면의 <title>을 만듭니다.
 */
export async function generateOrderMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Meta' });
  // 주문 확인은 사람마다 다른 화면이라 검색에 올리지 않습니다.
  return { title: t('order'), robots: { index: false } };
}

/**
 * 주문 확인 화면의 서버 쪽 껍데기입니다. 주문은 브라우저(Mock API)에만 있어서 내용은 OrderReceipt가 그립니다.
 */
export async function OrderCompletePage({ params }: { params: Params }) {
  // 주소의 언어와 주문번호를 꺼냅니다.
  const { locale, id } = await params;
  setRequestLocale(locale);
  return (
    <div className="px-4 py-12 sm:px-8">
      {/* 주소에 부호화돼 있던 주문번호를 원래 글자로 풉니다. */}
      <OrderReceipt id={decodeURIComponent(id)} />
    </div>
  );
}
