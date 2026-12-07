// Vitest 함수를 직접 가져옵니다.
import { describe, expect, it } from 'vitest';

// 테스트 대상입니다.
import { type CheckoutValues, validateCheckout } from './validate';

// 모든 칸이 올바른 예시 값입니다. 테스트마다 이 값에서 일부만 바꿔 씁니다.
const valid: CheckoutValues = {
  name: '홍길동',
  email: 'test@example.com',
  phone: '010-1234-5678',
  postalCode: '04524',
  address: '서울 중구 세종대로 110',
  paymentMethod: 'card',
  permitConfirmed: true,
};

describe('validateCheckout', () => {
  it('모두 맞으면 오류가 없다', () => {
    // 오류가 없으면 빈 객체입니다.
    expect(validateCheckout(valid, true)).toEqual({});
  });

  it('허가 확인은 진검이 있을 때만 필요하다', () => {
    // 확인란만 체크하지 않은 값입니다.
    const values = { ...valid, permitConfirmed: false };
    // 허가가 필요한 주문이면 오류, 필요 없는 주문이면 오류가 아닙니다.
    expect(validateCheckout(values, true).permitConfirmed).toBeDefined();
    expect(validateCheckout(values, false).permitConfirmed).toBeUndefined();
  });

  it('형식이 틀린 칸마다 안내를 준다', () => {
    // 이메일·전화번호·결제 수단 세 칸을 틀리게 만듭니다.
    const errors = validateCheckout({ ...valid, email: 'nope', phone: '12', paymentMethod: '' }, false);
    // 틀린 칸의 이름만 정확히 나와야 합니다.
    expect(Object.keys(errors).sort()).toEqual(['email', 'paymentMethod', 'phone']);
  });
});
