// 'use client': Mock API에서 주문을 읽어 그리는 클라이언트 컴포넌트입니다.
'use client';

// 언어와 번역을 읽는 훅입니다.
import { useLocale, useTranslations } from 'next-intl';

// 국가 이름·금액 형식·주문 상태 이름 함수입니다.
import { countryName, formatKRW, type Locale, orderStatusLabel } from '@snb/domain';

// 주문 한 건을 읽는 훅입니다.
import { useOrder } from '@/entities/order';
// 주문 줄의 이름을 화면 언어로 고르는 함수입니다.
import { orderLineName } from '@/entities/sword';
// 언어 경로를 붙여 주는 Link입니다.
import { Link } from '@/shared/i18n';
// 정적 배포에서 주소의 번호를 브라우저에서 읽는 훅입니다.
import { useRouteId } from '@/shared/lib';
// 버튼·구역 제목·금액 컴포넌트입니다.
import { Button, OrnamentHeading, PriceTag } from '@/shared/ui';

/**
 * "불러오는 중" 안내입니다. 두 곳에서 쓰여 작은 컴포넌트로 뺐습니다.
 */
function Loading() {
  const t = useTranslations('Order');
  return (
    <p aria-busy="true" className="py-24 text-center">
      {t('loading')}
    </p>
  );
}

/**
 * 주문 확인의 입구입니다. 정적 내보내기에서는 라우트의 id가 자리표시라 주소에서 주문번호를 읽습니다(shared/lib의 useRouteId).
 */
export function OrderReceipt({ id }: { id: string }) {
  // 실제 주문번호입니다. 아직 모르면(서버 렌더·hydrate 중) 빈 문자열입니다.
  const orderId = useRouteId(id);
  // 번호를 알면 영수증을, 모르면 불러오는 중을 그립니다. 훅(useOrder)은 조건부로 부를 수 없어 컴포넌트를 나눴습니다.
  return orderId ? <Receipt id={orderId} /> : <Loading />;
}

/**
 * 주문 영수증입니다: 주문번호·상태, 주문 상품과 금액, 배송지, 인쇄 버튼.
 */
function Receipt({ id }: { id: string }) {
  // 번역 묶음과 화면 언어입니다.
  const t = useTranslations('Order');
  const common = useTranslations('Common');
  const locale = useLocale() as Locale;
  // 원화 금액을 화면 언어에 맞춰 적는 함수입니다.
  const won = (value: number) => formatKRW(value, locale);
  // 주문을 읽습니다. `data: order`는 꺼내면서 이름을 바꾸는 문법입니다.
  const { data: order, isPending, isError } = useOrder(id);

  // 받는 중입니다.
  if (isPending) return <Loading />;
  // 받지 못했습니다(없는 주문이거나 열 권한이 없음). 둘을 구분해 알려 주지 않습니다.
  if (isError) {
    return (
      <div className="grid justify-items-center gap-4 py-24 text-center">
        <h1 className="text-2xl text-carved">{t('notFound')}</h1>
        {/* 다른 기기에서 열었거나 주문 키가 없으면 주문번호와 이메일로 찾을 수 있습니다. */}
        <p className="flex flex-wrap items-center justify-center gap-4">
          <Link href="/orders/lookup" className="inline-flex min-h-11 items-center underline underline-offset-4">
            {t('lookupLink')}
          </Link>
          <Link href="/" className="inline-flex min-h-11 items-center underline underline-offset-4">
            {common('backToWall')}
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-2xl gap-8">
      {/* 영수증 머리: 안내 문구, 제목, 주문번호와 상태입니다. */}
      <header className="grid justify-items-center gap-3 text-center">
        {/* 모양은 구역 제목이지만 문서 구조상 문단이라 as="p"로 태그만 바꿉니다. */}
        <OrnamentHeading as="p" className="w-full">
          {t('eyebrow')}
        </OrnamentHeading>
        <h1 className="text-3xl text-carved">{t('title')}</h1>
        <p className="text-ink-muted">
          {/* 주문번호는 굵게 보여 줍니다. */}
          {t('number')} <strong className="font-semibold tabular-nums text-ink">{order.id}</strong> ·{' '}
          {orderStatusLabel(order.status, locale)}
        </p>
        {/* 소지 허가 심사 중인 주문이면 안내를 덧붙입니다. */}
        {order.status === 'permit-review' ? <p className="text-sm text-ink-muted">{t('permitReview')}</p> : null}
      </header>

      {/* 주문 상품 구역입니다. */}
      <section aria-labelledby="receipt-lines" className="grid gap-3">
        <OrnamentHeading id="receipt-lines">{t('linesTitle')}</OrnamentHeading>
        <ul className="grid gap-2">
          {/* 주문 줄마다 '이름 × 수량 (출고지)'와 금액을 보여 줍니다. */}
          {order.lines.map((line) => (
            <li key={line.swordId} className="flex justify-between gap-4">
              <span>
                {orderLineName(line, locale)} × {line.quantity}{' '}
                <span className="text-sm text-ink-muted">
                  {t('shippedFrom', { country: countryName(line.origin, locale) })}
                </span>
              </span>
              {/* 줄 금액입니다. 주문 당시 정가가 남아 있으면 할인 전 금액도 함께 보여 줍니다. */}
              <PriceTag
                price={line.unitPrice * line.quantity}
                listPrice={line.listPrice === undefined ? undefined : line.listPrice * line.quantity}
                className="justify-end"
              />
            </li>
          ))}
        </ul>
        {/* 배송비·관세·부가세·결제 금액입니다. 주문할 때 서버가 계산해 저장한 값입니다. */}
        <dl className="grid grid-cols-[1fr_auto] gap-x-6 gap-y-1 border-t border-line pt-3">
          <dt className="text-ink-muted">{t('shipping')}</dt>
          <dd className="text-right tabular-nums">{won(order.amounts.shipping)}</dd>
          <dt className="text-ink-muted">{t('duty')}</dt>
          <dd className="text-right tabular-nums">{won(order.amounts.duty)}</dd>
          <dt className="text-ink-muted">{t('vat')}</dt>
          <dd className="text-right tabular-nums">{won(order.amounts.vat)}</dd>
          <dt className="text-lg">{t('paid')}</dt>
          <dd className="text-right text-lg tabular-nums">{won(order.amounts.total)}</dd>
        </dl>
      </section>

      {/* 배송지 구역입니다. */}
      <section aria-labelledby="receipt-shipping" className="grid gap-3">
        <OrnamentHeading id="receipt-shipping">{t('addressTitle')}</OrnamentHeading>
        <p>
          {order.customer.name} · {countryName(order.destination, locale)}
          <br />({order.customer.postalCode}) {order.customer.address}
        </p>
      </section>

      {/* 인쇄하면 영수증만 남깁니다(머리글·바닥글·이 버튼 줄은 print:hidden). */}
      <p className="flex flex-wrap items-center justify-center gap-4 print:hidden">
        {/* 브라우저의 인쇄 창을 엽니다. */}
        <Button type="button" variant="outline" className="min-h-11 rounded-sm" onClick={() => window.print()}>
          {t('print')}
        </Button>
        <Link href="/" className="inline-flex min-h-11 items-center underline underline-offset-4">
          {common('backToWall')}
        </Link>
      </p>
    </div>
  );
}
