// 이 파일은 Vitest 함수를 직접 가져오는 방식으로 썼습니다(전역으로 써도 같습니다).
import { afterEach, describe, expect, it, vi } from 'vitest';

// 테스트 대상입니다.
import { syncAcrossTabs } from './sync-across-tabs';

// 가짜 persist 저장소입니다. rehydrate가 불렸는지만 봅니다.
const fakeStore = (hydrated = true) => ({
  persist: { hasHydrated: () => hydrated, rehydrate: vi.fn() },
});

// 다른 탭이 localStorage를 바꾼 것처럼 storage 이벤트를 직접 일으킵니다.
const fire = (key: string | null) => window.dispatchEvent(new StorageEvent('storage', { key }));

describe('syncAcrossTabs', () => {
  // 테스트가 건 이벤트 듣기를 끝날 때 모두 풉니다. splice(0)은 배열을 비우면서 원소를 돌려줍니다.
  const stops: Array<() => void> = [];
  afterEach(() => stops.splice(0).forEach((stop) => stop()));

  it('다른 탭이 같은 키를 바꾸거나 저장소를 비우면 다시 불러온다', () => {
    const store = fakeStore();
    stops.push(syncAcrossTabs(store, 'snb-cart-v1'));
    // 같은 키가 바뀐 경우와, 저장소 전체가 비워진 경우(null)입니다.
    fire('snb-cart-v1');
    fire(null);
    expect(store.persist.rehydrate).toHaveBeenCalledTimes(2);
  });

  it('다른 키는 무시한다', () => {
    const store = fakeStore();
    stops.push(syncAcrossTabs(store, 'snb-cart-v1'));
    // 찜 목록 키는 장바구니 저장소와 상관없습니다.
    fire('snb-wishlist-v1');
    expect(store.persist.rehydrate).not.toHaveBeenCalled();
  });

  it('아직 불러오기 전(서버 렌더와 맞추는 중)이면 건너뛴다', () => {
    // 아직 첫 불러오기 전인 저장소입니다.
    const store = fakeStore(false);
    stops.push(syncAcrossTabs(store, 'snb-cart-v1'));
    fire('snb-cart-v1');
    expect(store.persist.rehydrate).not.toHaveBeenCalled();
  });
});
