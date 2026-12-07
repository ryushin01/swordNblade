// 도검 타입입니다.
import type { Sword } from './types';

/**
 * 도검 할인입니다. 기간은 한국 시간 날짜(YYYY-MM-DD)로 적고, 둘 다 생략할 수 있습니다.
 */
export interface SwordDiscount {
  // 할인율(%)입니다. 1~90의 정수입니다.
  rate: number;
  // 이날 0시(한국 시간)부터 시작합니다. 없으면 바로 시작합니다.
  startsAt?: string;
  // 이날 끝까지(한국 시간)입니다. 없으면 끝없이 이어집니다.
  endsAt?: string;
}

// 할인의 상태입니다: 진행 중, 시작 전, 끝남.
export type DiscountStatus = 'active' | 'scheduled' | 'ended';

/**
 * 어느 시각의 가격 정보입니다. rate가 0이면 할인이 없습니다.
 */
export interface PriceInfo {
  // 지금 내는 값, 정가, 할인율입니다.
  price: number;
  listPrice: number;
  rate: number;
}

// 화면 묶음마다 이 파일이 들어가므로, 입력 검증(validateDiscount)은 discount-validation.ts에 따로 둡니다.
// 날짜의 시작(0시)과 끝(23:59:59.999)을 한국 시간 기준 밀리초로 바꿉니다.
const startOfDay = (date: string) => Date.parse(`${date}T00:00:00+09:00`);
const endOfDay = (date: string) => Date.parse(`${date}T23:59:59.999+09:00`);

/**
 * 주어진 시각(now)에 할인이 어떤 상태인지 알려 줍니다. now를 인자로 받으므로 테스트에서 시각을 마음대로 정할 수 있습니다.
 */
export function discountStatus(discount: SwordDiscount, now: number): DiscountStatus {
  // 시작일 전이면 예정입니다.
  if (discount.startsAt && now < startOfDay(discount.startsAt)) return 'scheduled';
  // 종료일이 지났으면 끝났습니다.
  if (discount.endsAt && now > endOfDay(discount.endsAt)) return 'ended';
  return 'active';
}

/**
 * 할인가를 계산합니다. 100원 단위로 반올림합니다.
 */
export const discountedPrice = (price: number, rate: number): number =>
  Math.round((price * (100 - rate)) / 100 / 100) * 100;

/**
 * 주어진 시각의 판매가를 구합니다. 할인이 없거나 진행 중이 아니면 정가입니다.
 */
export function priceOf(sword: Pick<Sword, 'price' | 'discount'>, now: number): PriceInfo {
  const { discount } = sword;
  // 할인이 없거나 지금 적용되지 않으면 정가 그대로입니다.
  if (!discount || discountStatus(discount, now) !== 'active') {
    return { price: sword.price, listPrice: sword.price, rate: 0 };
  }
  // 할인 중이면 할인가와 정가, 할인율을 함께 돌려줍니다.
  return { price: discountedPrice(sword.price, discount.rate), listPrice: sword.price, rate: discount.rate };
}
