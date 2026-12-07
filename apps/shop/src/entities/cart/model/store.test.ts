// 이 파일은 Vitest 함수를 직접 가져옵니다.
import { beforeEach, describe, expect, it } from 'vitest';

// 테스트 대상입니다. 저장소는 컴포넌트 없이도 getState()로 바로 다룰 수 있습니다.
import { MAX_QUANTITY, selectItemCount, toValidDestination, toValidLines, useCartStore } from './store';

describe('cart store', () => {
  // 테스트마다 장바구니를 비우고 배송 국가를 한국으로 되돌립니다.
  beforeEach(() => useCartStore.setState({ lines: [], destination: 'KR' }));

  it('같은 상품을 담으면 수량을 더한다', () => {
    // 같은 도검을 1개, 이어서 2개 담습니다.
    useCartStore.getState().add('sw-001');
    useCartStore.getState().add('sw-001', 2);
    // 줄이 두 개가 아니라 수량 3인 한 줄이어야 합니다.
    expect(useCartStore.getState().lines).toEqual([{ swordId: 'sw-001', quantity: 3 }]);
  });

  it('수량은 1~최대 수량 사이로 맞춘다', () => {
    // 최대 수량보다 많이 담으면 최대 수량으로 맞춥니다.
    useCartStore.getState().add('sw-002', 99);
    expect(useCartStore.getState().lines[0]?.quantity).toBe(MAX_QUANTITY);
    // 0으로 바꾸면 1로 맞춥니다(빼기는 remove가 맡습니다).
    useCartStore.getState().setQuantity('sw-002', 0);
    expect(useCartStore.getState().lines[0]?.quantity).toBe(1);
  });

  it('총 개수를 센다', () => {
    useCartStore.getState().add('sw-001', 2);
    useCartStore.getState().add('sw-002', 1);
    // 2개 + 1개 = 3개입니다.
    expect(selectItemCount(useCartStore.getState())).toBe(3);
  });
});

describe('toValidLines', () => {
  it('형태가 맞는 줄만 남긴다', () => {
    // 배열이 아니면 빈 목록으로 봅니다.
    expect(toValidLines('oops')).toEqual([]);
    // 모양이 틀린 줄(숫자 id, null, 수량 0)은 버립니다.
    expect(toValidLines([{ swordId: 'a', quantity: 1 }, { swordId: 1 }, null, { swordId: 'b', quantity: 0 }])).toEqual([
      { swordId: 'a', quantity: 1 },
    ]);
    // 범위를 벗어난 수량과 소수 수량은 맞는 값으로 고칩니다.
    expect(
      toValidLines([
        { swordId: 'a', quantity: 99 },
        { swordId: 'b', quantity: 1.4 },
      ]),
    ).toEqual([
      { swordId: 'a', quantity: MAX_QUANTITY },
      { swordId: 'b', quantity: 1 },
    ]);
  });

  it('같은 도검이 여러 줄이면 한 줄로 합친다', () => {
    // 같은 도검이 두 줄이면 수량을 더해 한 줄로 만듭니다.
    expect(
      toValidLines([
        { swordId: 'a', quantity: 2 },
        { swordId: 'b', quantity: 1 },
        { swordId: 'a', quantity: 2 },
      ]),
    ).toEqual([
      { swordId: 'a', quantity: 4 },
      { swordId: 'b', quantity: 1 },
    ]);
  });
});

describe('toValidDestination', () => {
  it('관세 표에 있는 배송 국가만 받고, 깨진 값이면 지금 값을 둔다', () => {
    // 표에 있는 국가는 받고, 없는 값·문자열이 아닌 값은 지금 값을 둡니다.
    expect(toValidDestination('JP', 'KR')).toBe('JP');
    expect(toValidDestination('ZZ', 'KR')).toBe('KR');
    expect(toValidDestination(42, 'US')).toBe('US');
    expect(toValidDestination(undefined, 'KR')).toBe('KR');
  });
});
