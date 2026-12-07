// 주문서에 적는 값들입니다.
export interface CheckoutValues {
  name: string;
  email: string;
  phone: string;
  postalCode: string;
  address: string;
  // 결제 수단입니다. ''는 아직 고르지 않은 상태입니다.
  paymentMethod: '' | 'card' | 'transfer';
  // 소지 허가 안내를 확인했는지입니다.
  permitConfirmed: boolean;
}

/**
 * 칸마다 오류가 있으면 true입니다. 안내 문구는 화면이 언어에 맞게 고릅니다(messages의 Checkout.errors).
 * Partial<Record<키, true>>: 모든 칸이 "있을 수도 없을 수도 있는" 객체입니다. 오류가 없는 칸은 아예 없습니다.
 */
export type CheckoutErrors = Partial<Record<keyof CheckoutValues, true>>;

/**
 * 화면에 보여 줄 칸의 순서입니다. 오류 요약도 이 순서를 따릅니다.
 */
export const FIELD_ORDER: Array<keyof CheckoutValues> = [
  'name',
  'email',
  'phone',
  'postalCode',
  'address',
  'paymentMethod',
  'permitConfirmed',
];

/**
 * 주문서 값을 검사해 틀린 칸을 알려 줍니다. 순수 함수라 화면 없이도 테스트할 수 있습니다.
 * (같은 검사를 Mock 서버도 한 번 더 합니다. 브라우저의 검사는 편의이고, 믿을 수 있는 검사는 서버 쪽입니다.)
 */
export function validateCheckout(values: CheckoutValues, needsPermit: boolean): CheckoutErrors {
  // 틀린 칸을 모을 빈 객체입니다.
  const errors: CheckoutErrors = {};
  // 공백만 있으면 빈 것으로 봅니다(trim).
  if (!values.name.trim()) errors.name = true;
  // 이메일은 '무엇@무엇.무엇' 모양인지만 봅니다. 공백과 @가 섞이지 않았는지 확인하는 간단한 정규식입니다.
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) errors.email = true;
  // 전화번호는 숫자만 세어 7자리 이상인지 봅니다. \D는 "숫자가 아닌 글자"입니다.
  if (values.phone.replace(/\D/g, '').length < 7) errors.phone = true;
  if (!values.postalCode.trim()) errors.postalCode = true;
  if (!values.address.trim()) errors.address = true;
  // 결제 수단을 골랐는지 봅니다.
  if (!values.paymentMethod) errors.paymentMethod = true;
  // 소지 허가가 필요한 주문이면 확인란을 체크했는지 봅니다.
  if (needsPermit && !values.permitConfirmed) errors.permitConfirmed = true;
  return errors;
}
