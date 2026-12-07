// 저장소 키를 가져옵니다.
import { SITE } from '@/shared/config';

// 테스트 대상입니다.
import { toValidIds, useWishlistStore } from './store';

describe('useWishlistStore', () => {
  // 테스트마다 찜 목록을 비웁니다.
  beforeEach(() => useWishlistStore.setState({ ids: [] }));

  it('한 번 누르면 담고 다시 누르면 뺀다', () => {
    // 저장소에서 toggle 함수를 꺼냅니다.
    const { toggle } = useWishlistStore.getState();
    // 두 도검을 찜하고,
    toggle('sw-001');
    toggle('sw-002');
    expect(useWishlistStore.getState().ids).toEqual(['sw-001', 'sw-002']);
    // 첫 도검을 다시 누르면 빠집니다.
    toggle('sw-001');
    expect(useWishlistStore.getState().ids).toEqual(['sw-002']);
  });

  it('깨진 저장값은 문자열 배열만 남긴다', () => {
    // 배열이 아니거나 문자열이 아닌 원소는 버립니다.
    expect(toValidIds('oops')).toEqual([]);
    expect(toValidIds(['a', 1, null, 'b'])).toEqual(['a', 'b']);
  });

  it('저장값이 JSON으로 깨져 있어도 불러오기를 끝내고 빈 목록으로 시작한다', async () => {
    // 깨진 JSON을 넣어 두고 불러옵니다.
    localStorage.setItem(SITE.wishlistStorageKey, '{broken');
    await useWishlistStore.persist.rehydrate();
    // 불러오기가 끝났다고 표시돼야 화면이 로딩에서 벗어납니다.
    expect(useWishlistStore.persist.hasHydrated()).toBe(true);
    expect(useWishlistStore.getState().ids).toEqual([]);
    // 깨진 값은 지워졌어야 합니다.
    expect(localStorage.getItem(SITE.wishlistStorageKey)).not.toBe('{broken');
  });
});
