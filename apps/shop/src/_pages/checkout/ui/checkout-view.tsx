// 'use client': 장바구니(브라우저 저장소)를 읽어 그리는 클라이언트 컴포넌트입니다.
'use client';

// 상태를 만드는 훅입니다.
import { useState } from 'react';
// 언어와 번역을 읽는 훅입니다.
import { useLocale, useTranslations } from 'next-intl';

// 국가 이름·소지 허가 안내 함수와 타입입니다.
import { countryName, type Locale, type Order, permitNote } from '@snb/domain';

// 장바구니 저장소입니다(주문 뒤 비우기).
import { useCartStore } from '@/entities/cart';
// 관세·부가세 예상액 표입니다.
import { CustomsBreakdown } from '@/entities/tariff';
// 장바구니 견적 훅입니다. 장바구니 화면과 같은 계산을 써서 금액이 같습니다.
import { useCartQuote } from '@/features/cart-quote';
// 언어 경로를 붙여 주는 Link와 router입니다.
import { Link, useRouter } from '@/shared/i18n';
// 구역 제목과 금액 컴포넌트입니다.
import { OrnamentHeading, PriceTag } from '@/shared/ui';

// 주문서 폼입니다.
import { CheckoutForm } from './checkout-form';

/**
 * 주문서 내용입니다: 왼쪽에 폼, 오른쪽에 주문 요약(품목·관세·합계).
 */
export function CheckoutView() {
  // 번역 묶음과 화면 언어입니다.
  const t = useTranslations('Checkout');
  const common = useTranslations('Common');
  const locale = useLocale() as Locale;
  // 주문 뒤 주문 확인 화면으로 보내는 데 씁니다.
  const router = useRouter();
  // 장바구니를 비우는 함수입니다.
  const clear = useCartStore((state) => state.clear);
  // 견적입니다.
  const quote = useCartQuote();
  // 방금 만든 주문의 번호입니다. 주문 확인 화면으로 넘어가는 잠깐 동안 안내를 보여 주는 데 씁니다.
  const [placedId, setPlacedId] = useState<string | null>(null);
  // 들어올 때 이미 주문할 수 없는(품절·재고 부족) 장바구니였는지입니다. null은 "아직 모름"입니다.
  // 작성하는 사이 재고가 줄면 폼은 그대로 두고 오류 요약이 알립니다.
  const [arrivedBlocked, setArrivedBlocked] = useState<boolean | null>(null);

  // 주문이 끝났으면 "주문했습니다" 안내만 보여 줍니다. (장바구니를 비우면 아래의 '빈 장바구니' 화면이 잠깐 보이는 것을 막습니다.)
  if (placedId) {
    return (
      <p role="status" className="py-24 text-center">
        {t('placed', { id: placedId })}
      </p>
    );
  }

  // 불러오는 중입니다.
  if (quote.status === 'loading') {
    return (
      <p aria-busy="true" className="py-24 text-center">
        {t('preparing')}
      </p>
    );
  }
  // 상품이나 관세 표를 받지 못했습니다.
  if (quote.status === 'error') {
    return (
      <p role="alert" className="py-24 text-center">
        {t('loadError')}
      </p>
    );
  }

  // 견적이 준비됐습니다. 필요한 값을 꺼냅니다.
  const { destination, items, estimate, needsPermit, rule, config, blocked } = quote;
  // 처음 준비된 순간의 "막혀 있었는지"를 한 번 기억합니다(렌더 중 state 맞추기 패턴).
  if (arrivedBlocked === null) setArrivedBlocked(blocked);
  // 장바구니를 고쳐 주문할 수 있게 되면 그 뒤에는 막지 않습니다. 작성 중에 다시 막히면 폼과 입력값을 두고 오류 요약이 알립니다.
  else if (arrivedBlocked && !blocked) setArrivedBlocked(false);

  // 빈 장바구니로 들어온 경우입니다.
  if (items.length === 0) {
    return (
      <div className="grid justify-items-center gap-4 py-24 text-center">
        <p className="text-lg">{t('empty')}</p>
        <Link href="/" className="underline underline-offset-4">
          {common('browse')}
        </Link>
      </div>
    );
  }

  // 들어올 때부터 주문할 수 없는 장바구니였으면 폼 대신 장바구니로 가는 안내를 보여 줍니다.
  if (arrivedBlocked && blocked) {
    return (
      <div className="grid justify-items-center gap-4 py-24 text-center">
        <p className="text-lg">{t('blocked')}</p>
        <Link href="/cart" className="inline-flex min-h-11 items-center underline underline-offset-4">
          {t('toCart')}
        </Link>
      </div>
    );
  }

  // 주문이 성공하면: 번호를 기억하고, 장바구니를 비우고, 주문 확인 화면으로 갑니다.
  const handlePlaced = (order: Order) => {
    setPlacedId(order.id);
    clear();
    // replace라서 뒤로 가기를 눌러도 주문서로 돌아오지 않습니다(같은 주문을 두 번 넣는 실수 방지).
    router.replace(`/orders/${order.id}`);
  };

  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_26rem]">
      {/* 왼쪽: 주문서입니다. */}
      <section aria-labelledby="checkout-form-title" className="grid content-start gap-6">
        <h2 id="checkout-form-title" className="sr-only">
          {t('formTitle')}
        </h2>
        {/* 배송 국가와, 바꾸려면 장바구니로 가라는 링크입니다. */}
        <p>
          {t('destination')} <strong className="font-semibold">{countryName(destination, locale)}</strong>{' '}
          <Link href="/cart" className="text-sm underline underline-offset-4">
            {t('changeInCart')}
          </Link>
        </p>
        <CheckoutForm
          destination={destination}
          // 견적의 품목에서 주문에 필요한 값(도검 id·수량)만 추립니다.
          lines={items.map(({ line }) => ({ swordId: line.swordId, quantity: line.quantity }))}
          needsPermit={needsPermit}
          permitNote={permitNote(rule, locale)}
          expectedTotal={estimate.totals.total}
          // [id, 이름] 쌍의 배열을 객체로 바꿉니다.
          swordNames={Object.fromEntries(items.map(({ sword }) => [sword.id, sword.name]))}
          onPlaced={handlePlaced}
        />
      </section>
      {/* 오른쪽: 주문 요약입니다. <aside>는 본문을 보조하는 내용이라는 뜻입니다. */}
      <aside aria-labelledby="checkout-summary-title" className="grid content-start gap-5">
        <OrnamentHeading id="checkout-summary-title">{t('summaryTitle')}</OrnamentHeading>
        <ul className="grid gap-2">
          {/* 품목마다 '이름 × 수량'과 금액을 보여 줍니다. */}
          {items.map(({ line, sword, pricing }) => (
            <li key={sword.id} className="flex justify-between gap-4">
              <span>
                {sword.name} × {line.quantity}
              </span>
              {/* 수량을 곱한 금액입니다. 할인 중이면 정가도 함께 보입니다. */}
              <PriceTag
                price={pricing.price * line.quantity}
                listPrice={pricing.listPrice * line.quantity}
                className="justify-end"
              />
            </li>
          ))}
        </ul>
        {/* 출고지별 관세·부가세와 결제 예정 금액입니다. */}
        <CustomsBreakdown estimate={estimate} config={config} />
      </aside>
    </div>
  );
}
