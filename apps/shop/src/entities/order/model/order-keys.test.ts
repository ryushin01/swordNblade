// Vitest 함수를 직접 가져옵니다.
import { afterEach, describe, expect, it, vi } from 'vitest';

// 저장소 키를 확인하려고 가져옵니다.
import { SITE } from '@/shared/config';

// 테스트 대상입니다.
import { orderKeyFor, rememberOrderKey } from './order-keys';

describe('order keys', () => {
  // 테스트마다 localStorage를 비웁니다.
  afterEach(() => localStorage.clear());

  it('주문 키를 기억하고, 같은 주문은 새 키로 바꾼다', () => {
    // 같은 주문에 키를 두 번 저장하면 나중 것이 남습니다.
    rememberOrderKey('SNB-20261116-0001', 'a');
    rememberOrderKey('SNB-20261116-0001', 'b');
    expect(orderKeyFor('SNB-20261116-0001')).toBe('b');
    // 저장한 적 없는 주문은 undefined입니다.
    expect(orderKeyFor('SNB-20261116-0002')).toBeUndefined();
  });

  it('30개를 넘으면 오래된 것부터 지운다', () => {
    // 31개를 저장하면 첫 번째가 밀려납니다.
    for (let n = 1; n <= 31; n++) rememberOrderKey(`SNB-${n}`, `key-${n}`);
    expect(orderKeyFor('SNB-1')).toBeUndefined();
    expect(orderKeyFor('SNB-31')).toBe('key-31');
  });

  it('저장값이 깨져 있으면 없는 것으로 본다', () => {
    // JSON이 깨진 경우입니다.
    localStorage.setItem(SITE.orderKeysStorageKey, '{oops');
    expect(orderKeyFor('SNB-1')).toBeUndefined();
    // 값이 문자열이 아닌 경우입니다.
    localStorage.setItem(SITE.orderKeysStorageKey, JSON.stringify({ 'SNB-1': 42 }));
    expect(orderKeyFor('SNB-1')).toBeUndefined();
  });

  it('저장소를 쓸 수 없으면 새로고침 전까지 메모리에 둔다(비회원 주문 조회 뒤 주문 확인)', () => {
    // localStorage 쓰기가 막힌 브라우저를 흉내 냅니다.
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('저장소를 쓸 수 없습니다.', 'SecurityError');
    });
    // 실패하든 성공하든 finally에서 원래 함수로 되돌립니다.
    try {
      rememberOrderKey('SNB-20261116-0003', 'memory-key');
      // 저장소에는 없지만 메모리에서 찾을 수 있어야 합니다.
      expect(localStorage.getItem(SITE.orderKeysStorageKey)).toBeNull();
      expect(orderKeyFor('SNB-20261116-0003')).toBe('memory-key');
    } finally {
      setItem.mockRestore();
    }
  });

  it('저장소에 옛 키가 있는데 쓰기만 실패하면 메모리의 새 키를 쓰고, 다시 저장되면 저장소의 키를 쓴다', () => {
    // 먼저 옛 키를 정상적으로 저장합니다.
    rememberOrderKey('SNB-20261116-0004', 'old');
    // 그 뒤 쓰기만 실패하게 만듭니다.
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('저장 공간이 가득 찼습니다.', 'QuotaExceededError');
    });
    try {
      rememberOrderKey('SNB-20261116-0004', 'new');
    } finally {
      setItem.mockRestore();
    }
    // 저장소의 옛 키가 아니라 메모리의 새 키를 써야 합니다.
    expect(orderKeyFor('SNB-20261116-0004')).toBe('new');

    // 저장에 성공하면 메모리의 키를 지우므로 저장소의 키를 따릅니다.
    rememberOrderKey('SNB-20261116-0004', 'newest');
    expect(orderKeyFor('SNB-20261116-0004')).toBe('newest');
  });
});
