// 'use client': 저장소와 서버 데이터를 읽는 훅이라 브라우저에서 동작합니다.
'use client';

// 지금 화면의 언어를 읽는 훅입니다.
import { useLocale } from 'next-intl';

// 관세 계산·규칙 찾기·판매가 계산·소지 허가 판정·배송 국가 확인 함수입니다(도메인 패키지).
import {
  estimateCustoms,
  findCountryRule,
  type Locale,
  priceOf,
  requiresPossessionPermit,
  resolveDestination,
} from '@snb/domain';

// 장바구니 저장소와 불러오기 훅입니다.
import { useCartHydrated, useCartStore } from '@/entities/cart';
// 도검 번역 함수와 도검 목록 훅입니다.
import { localizeForLocale, useSwords } from '@/entities/sword';
// 관세 설정 훅입니다.
import { useCustomsConfig } from '@/entities/tariff';
// 분 단위의 '지금'입니다.
import { useNow } from '@/shared/lib/use-now';

/**
 * 담은 수량을 지금 재고로 채울 수 없는 줄의 사정입니다. 품절이면 sold-out, 일부만 남았으면 short(남은 재고 포함).
 * kind 값으로 모양이 갈리는 타입을 "구별된 유니온"이라고 합니다. kind를 확인하면 TypeScript가 stock의 유무를 알아냅니다.
 */
export type StockIssue = { kind: 'sold-out' } | { kind: 'short'; stock: number };

/**
 * 담은 수량과 재고를 비교해 문제가 있으면 그 사정을, 없으면 undefined를 돌려줍니다.
 */
export const stockIssueOf = (quantity: number, stock: number): StockIssue | undefined => {
  // 재고가 없으면 품절입니다.
  if (stock <= 0) return { kind: 'sold-out' };
  // 담은 수량보다 재고가 적으면 재고 부족입니다.
  if (quantity > stock) return { kind: 'short', stock };
  // 문제가 없습니다.
  return undefined;
};

/**
 * 장바구니 품목을 상품 정보와 합치고, 고른 배송지 기준으로 관세와 소지 허가 여부를 계산합니다.
 * 장바구니와 주문서가 함께 써서 두 화면의 금액이 늘 같습니다. 금액은 지금 시각의 판매가(할인 적용)입니다.
 * - loading: 기기에 저장한 장바구니, 상품 목록, 관세 표를 받는 중
 * - error: 상품 목록이나 관세 표를 받지 못함
 * - ready: 계산 결과(품목이 비었을 수 있음). 담은 뒤 품절되거나 재고가 줄어든 줄이 있으면 blocked
 * 계산 결과를 state에 넣지 않고 렌더할 때마다 계산합니다. 입력(장바구니·상품·설정·시각)이 바뀌면 저절로 다시 계산되어 어긋날 일이 없습니다.
 */
export function useCartQuote() {
  // 지금 화면의 언어입니다.
  const locale = useLocale() as Locale;
  // 저장된 장바구니를 불러왔는지입니다.
  const hydrated = useCartHydrated();
  // 장바구니의 줄 목록입니다. 선택자로 필요한 값만 구독합니다.
  const lines = useCartStore((state) => state.lines);
  // 저장돼 있는 배송 국가입니다.
  const savedDestination = useCartStore((state) => state.destination);
  // 전체 도검 목록(가격·재고 포함)입니다.
  const swords = useSwords();
  // 관세 설정입니다.
  const config = useCustomsConfig();
  // 판매가를 가르는 지금 시각입니다.
  const now = useNow();

  // 하나라도 준비 중이면 loading입니다. `as const`는 status를 'loading'이라는 정확한 글자 타입으로 고정합니다.
  if (!hydrated || swords.isPending || config.isPending) return { status: 'loading' } as const;
  // 하나라도 실패했으면 error입니다. 여기까지 지나면 TypeScript는 swords.data와 config.data가 있다고 압니다.
  if (swords.isError || config.isError) return { status: 'error' } as const;

  // 관세 표에 없는 배송 국가(깨진 저장값 등)는 대한민국으로 계산해 화면이 멈추지 않게 합니다.
  const destination = resolveDestination(config.data, savedDestination);
  // 장바구니의 줄마다 상품 정보를 붙입니다. 판매가 끝나 목록에 없는 상품은 뺍니다.
  // flatMap은 "바꾸면서 거르기"에 씁니다. 빈 배열([])을 돌려주면 그 줄은 결과에서 빠집니다.
  const items = lines.flatMap((line) => {
    // 줄의 도검 id로 상품을 찾습니다.
    const sword = swords.data.find((item) => item.id === line.swordId);
    return sword
      ? [
          {
            // 원래 줄(도검 id·수량)입니다.
            line,
            // 화면 언어로 바꾼 도검입니다.
            sword: localizeForLocale(sword, locale),
            // 지금 시각의 판매가·정가·할인율입니다.
            pricing: priceOf(sword, now),
            // 재고 문제가 있는지입니다.
            stockIssue: stockIssueOf(line.quantity, sword.stock),
          },
        ]
      : [];
  });
  // 관세를 계산합니다. 계산에는 출고지·단가·수량만 필요합니다.
  const estimate = estimateCustoms(
    items.map(({ line, sword, pricing }) => ({
      origin: sword.origin,
      unitPrice: pricing.price,
      quantity: line.quantity,
    })),
    // 배송 국가입니다.
    destination,
    // 관세 설정입니다.
    config.data,
  );
  return {
    // 계산이 끝난 상태입니다.
    status: 'ready',
    destination,
    config: config.data,
    items,
    estimate,
    // 소지 허가가 필요한 도검(날 길이 등 기준)이 하나라도 있는지입니다.
    needsPermit: items.some(({ sword }) => requiresPossessionPermit(sword.specs)),
    // 배송 국가의 관세 규칙입니다.
    rule: findCountryRule(config.data, destination),
    // 품절·재고 부족 줄이 하나라도 있어 이대로는 주문할 수 없는지입니다.
    blocked: items.some(({ stockIssue }) => stockIssue !== undefined),
  } as const;
}
