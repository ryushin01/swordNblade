// 'use client': 분마다 바뀌는 '지금'(useNow)을 쓰므로 클라이언트 컴포넌트입니다.
'use client';

// priceOf: 주어진 시각에 할인 기간인지 보고 판매가·정가·할인율을 계산합니다.
import { priceOf, type Sword } from '@snb/domain';

// 분 단위의 '지금'을 주는 훅입니다.
import { useNow } from '@/shared/lib/use-now';
// 금액을 그리는 컴포넌트입니다.
import { PriceTag } from '@/shared/ui';

/**
 * 지금 시각의 판매가입니다. 할인 기간이면 정가·할인가·할인율을 함께 보여 줍니다.
 * 계산(priceOf)은 도메인 패키지가, 그리기(PriceTag)는 shared/ui가 맡고, 이 컴포넌트는 둘을 "지금"으로 이어 줍니다.
 */
export function SwordPrice({
  sword,
  size,
  className,
}: {
  // 가격 계산에 필요한 두 속성만 받습니다.
  sword: Pick<Sword, 'price' | 'discount'>;
  size?: 'inherit' | 'lg';
  className?: string;
}) {
  // 분이 바뀌면 useNow가 다시 그리게 해서, 할인이 시작·끝나는 순간 가격이 저절로 바뀝니다.
  const { price, listPrice, rate } = priceOf(sword, useNow());
  return <PriceTag price={price} listPrice={listPrice} rate={rate} size={size} className={className} />;
}
