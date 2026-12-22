// 'use client': 브라우저에 저장된 장바구니를 읽어 그리는 클라이언트 컴포넌트입니다.
'use client';

// 언어와 번역을 읽는 훅입니다.
import { useLocale, useTranslations } from 'next-intl';

// 국가 이름·금액 형식·소지 허가 안내 함수와 도검 타입입니다.
import { countryName, formatKRW, type Locale, permitNote, type Sword } from '@snb/domain';
// 도검 부조 SVG입니다.
import { SwordRelief } from '@snb/sword-art';

// 부조 대신 쓸 대표 사진을 찾는 함수입니다.
import { swordCoverPhoto } from '@/entities/sword';
// 관세·부가세 예상액 표입니다.
import { CustomsBreakdown } from '@/entities/tariff';
// 장바구니 견적(품목·관세·재고 문제)을 계산하는 훅입니다.
import { useCartQuote } from '@/features/cart-quote';
// 배송 국가 셀렉트입니다.
import { DestinationSelect } from '@/features/choose-destination';
// 언어 경로를 붙여 주는 Link입니다.
import { Link } from '@/shared/i18n';
// 클래스 이름을 합치는 도우미입니다.
import { cn } from '@/shared/lib';
// 줄을 지울 때 초점을 지키는 훅입니다.
import { useRemovalFocus } from '@/shared/lib/use-removal-focus';
// 버튼 클래스·합계 알림·구역 제목·금액 컴포넌트입니다.
import { buttonVariants, LiveTotal, OrnamentHeading, PriceTag } from '@/shared/ui';

// 수량 셀렉트와 지우기 버튼입니다.
import { QuantitySelect, RemoveLineButton } from './cart-line-controls';

/**
 * 장바구니 내용입니다: 왼쪽에 담은 도검 표, 오른쪽에 배송 국가와 관세 예상액·주문 버튼.
 */
export function CartView() {
  // 번역 묶음과 화면 언어입니다.
  const t = useTranslations('Cart');
  const common = useTranslations('Common');
  const customs = useTranslations('Customs');
  const locale = useLocale() as Locale;
  // 견적입니다. status로 불러오는 중·오류·준비됨이 갈립니다.
  const quote = useCartQuote();
  // 줄을 지우면 다음 줄의 삭제 버튼으로, 모두 지우면 빈 장바구니 안내로 초점을 옮깁니다.
  const { fallbackRef, beforeRemove } = useRemovalFocus<HTMLParagraphElement>();

  // 불러오는 중입니다. aria-busy로 "아직 준비 중"임을 알립니다.
  if (quote.status === 'loading') {
    return (
      <p aria-busy="true" className="py-24 text-center">
        {t('loading')}
      </p>
    );
  }

  // 상품이나 관세 표를 받지 못한 경우입니다.
  if (quote.status === 'error') {
    return (
      <p role="alert" className="py-24 text-center">
        {t('loadError')}
      </p>
    );
  }

  // 여기부터 status는 'ready'입니다. 필요한 값을 꺼냅니다.
  const { items, estimate, needsPermit, rule, config, blocked } = quote;

  // 빈 장바구니입니다.
  if (items.length === 0) {
    return (
      <div className="grid justify-items-center gap-4 py-24 text-center">
        {/* 마지막 줄을 지웠을 때 초점이 올 자리입니다(ref와 tabIndex={-1}). */}
        <p ref={fallbackRef} tabIndex={-1} className="text-lg">
          {t('empty')}
        </p>
        {/* 링크에 버튼 모양만 입힙니다. 이동은 링크(<a>), 동작은 버튼(<button>)이라는 원칙을 지킵니다. */}
        <Link href="/" className={cn(buttonVariants({ variant: 'outline' }), 'h-11 rounded-sm bg-transparent px-6')}>
          {common('browse')}
        </Link>
      </div>
    );
  }

  return (
    // 넓은 화면(lg 이상)에서는 표와 요약을 두 칸으로 나눕니다.
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_26rem]">
      {/* 왼쪽: 담은 도검 표입니다. */}
      <section aria-labelledby="cart-lines-title" className="grid content-start gap-4">
        {/* 구역 제목은 화면 낭독기용으로만 둡니다. */}
        <h2 id="cart-lines-title" className="sr-only">
          {t('linesTitle')}
        </h2>
        {/* 표 형태의 자료는 <table>로 씁니다. 화면 낭독기가 "몇 행 몇 열, 어느 머리글"인지 읽어 줍니다. */}
        <table className="w-full border-collapse text-left">
          {/* 표의 이름입니다. */}
          <caption className="sr-only">{t('caption')}</caption>
          <thead className="text-sm small-caps text-ink-muted">
            <tr className="border-b border-line">
              {/* scope="col": 이 칸이 세로줄(열)의 머리글임을 알립니다. */}
              <th scope="col" className="py-2 font-normal">
                {t('colSword')}
              </th>
              {/* 출고지 열은 좁은 화면에서 숨기고, 대신 이름 아래에 적습니다. */}
              <th scope="col" className="hidden py-2 font-normal sm:table-cell">
                {t('colOrigin')}
              </th>
              <th scope="col" className="py-2 font-normal">
                {t('colQuantity')}
              </th>
              <th scope="col" className="py-2 text-right font-normal">
                {t('colAmount')}
              </th>
              {/* 지우기 열은 머리글 글자를 숨깁니다(빈 머리글 칸을 두지 않으려고). */}
              <th scope="col" className="py-2 font-normal">
                <span className="sr-only">{t('colRemove')}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {/* 품목마다 한 줄씩 그립니다. 매개변수에서 바로 구조 분해로 필요한 값을 꺼냅니다. */}
            {items.map(({ line, sword, pricing, stockIssue }) => (
              <tr key={sword.id} className="border-b border-line align-middle">
                {/* scope="row": 이 칸(도검 이름)이 가로줄(행)의 머리글입니다. */}
                <th scope="row" className="py-3 pr-2 font-normal">
                  <span className="flex items-center gap-3">
                    {/* 작은 그림입니다(상품 사진이 있으면 사진, 없으면 부조). 좁은 화면에서는 숨깁니다. */}
                    <LineFigure sword={sword} />
                    <span className="grid">
                      {/* 도검 상세로 가는 링크입니다. */}
                      <Link href={`/swords/${sword.slug}`} className="text-lg underline-offset-4 hover:underline">
                        {sword.name}
                      </Link>
                      {/* 단가입니다(할인 중이면 정가·할인가). */}
                      <PriceTag
                        price={pricing.price}
                        listPrice={pricing.listPrice}
                        rate={pricing.rate}
                        className="text-sm text-ink-muted"
                      />
                      {/* 좁은 화면에서만 보이는 출고지입니다. */}
                      <span className="text-sm text-ink-muted sm:hidden">
                        {t('shippedFrom', { country: countryName(sword.origin, locale) })}
                      </span>
                      {/* 담은 뒤 품절되거나 재고가 줄면 글자로 알리고 고칠 방법을 적습니다(색만으로 알리지 않음). */}
                      {stockIssue ? (
                        <span className="text-sm text-danger">
                          {stockIssue.kind === 'sold-out' ? t('soldOut') : t('short', { stock: stockIssue.stock })}
                        </span>
                      ) : null}
                    </span>
                  </span>
                </th>
                {/* 넓은 화면의 출고지 열입니다. */}
                <td className="hidden py-3 sm:table-cell">{countryName(sword.origin, locale)}</td>
                <td className="py-3">
                  <QuantitySelect swordId={sword.id} name={sword.name} quantity={line.quantity} stock={sword.stock} />
                </td>
                {/* 이 줄의 금액(단가 × 수량)입니다. */}
                <td className="py-3 text-right tabular-nums">{formatKRW(pricing.price * line.quantity, locale)}</td>
                <td className="py-3 text-right">
                  <RemoveLineButton swordId={sword.id} name={sword.name} onBeforeRemove={beforeRemove} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {/* 소지 허가가 필요한 도검이 있으면 배송 국가에 맞는 안내를 보여 줍니다. */}
        {needsPermit ? (
          <p className="text-sm text-ink-muted">
            <strong className="font-semibold text-accent">{t('permitLabel')}</strong> · {permitNote(rule, locale)}
          </p>
        ) : null}
      </section>

      {/* 오른쪽: 주문 요약입니다. */}
      <section aria-labelledby="cart-summary-title" className="grid content-start gap-5">
        <OrnamentHeading id="cart-summary-title">{t('summaryTitle')}</OrnamentHeading>
        {/* 배송 국가를 바꾸면 관세가 바로 다시 계산됩니다. */}
        <DestinationSelect config={config} />
        {/* 합계가 바뀌면 화면 낭독기에 알려 주는 숨은 영역입니다. */}
        <LiveTotal label={customs('total')} total={estimate.totals.total} />
        {/* 출고지별 관세·부가세와 합계입니다. */}
        <CustomsBreakdown estimate={estimate} config={config} />
        {/* 재고 문제가 있으면 주문 버튼 대신 안내를, 없으면 주문서로 가는 링크를 보여 줍니다. */}
        {blocked ? (
          <p className="rounded-sm border border-danger p-3 text-sm text-danger">{t('blocked')}</p>
        ) : (
          <Link href="/checkout" className={cn(buttonVariants({ size: 'lg' }), 'h-12 rounded-sm text-base small-caps')}>
            {t('checkout')}
          </Link>
        )}
      </section>
    </div>
  );
}

/** 장바구니 줄의 작은 그림입니다. 상품 사진이 있는 도검은 사진을, 없으면 부조를 그립니다. */
function LineFigure({ sword }: { sword: Pick<Sword, 'slug' | 'art'> }) {
  const cover = swordCoverPhoto(sword.slug);
  return cover ? (
    // 옆의 도검 이름이 같은 내용을 전하므로 장식(대체 텍스트 없음)입니다.
    // 저장소에 넣어 둔 작은 WebP를 그대로 씁니다(next/image는 번들을 키워 쓰지 않음).
    <picture className="hidden size-16 shrink-0 sm:block">
      <img src={cover.thumb} alt="" width={64} height={64} className="size-full object-contain" />
    </picture>
  ) : (
    <SwordRelief art={sword.art} className="hidden size-16 shrink-0 sm:block" pigment={0.7} />
  );
}
