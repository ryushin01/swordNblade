// 테스트 대상입니다.
import { safeNextPath } from './safe-next';

describe('safeNextPath', () => {
  it('내부 경로만 받는다', () => {
    // 내부 경로는 받은 그대로 돌려줍니다(쿼리와 역슬래시가 있어도).
    expect(safeNextPath('/checkout')).toBe('/checkout');
    expect(safeNextPath('/account?tab=orders')).toBe('/account?tab=orders');
    expect(safeNextPath('/cart?note=a\\b')).toBe('/cart?note=a\\b');
  });

  it('외부 주소나 우회 주소는 기본값으로 돌린다', () => {
    // 공격에 쓰이는 여러 모양을 한 번에 돌려 봅니다.
    for (const bad of [
      'https://evil.com',
      '//evil.com',
      '/\\evil.com',
      '/\t/evil.com',
      '/\n/evil.com',
      'javascript:alert(1)',
      '',
      undefined,
      null,
    ]) {
      // 모두 기본 주소(/account)로 돌아가야 합니다.
      expect(safeNextPath(bad)).toBe('/account');
    }
  });
});
