import { renderHook } from '@testing-library/react';

import { useStorageChange } from './use-storage-change';

// 다른 탭이 저장소를 바꾼 것처럼 storage 이벤트를 보냅니다.
const fire = (key: string | null) => window.dispatchEvent(new StorageEvent('storage', { key }));

describe('useStorageChange', () => {
  it('지켜보는 키가 바뀌거나 저장소가 통째로 비워지면 알리고, 다른 키는 무시한다', () => {
    const onChange = vi.fn();
    renderHook(() => useStorageChange('snb-db-v1', onChange));
    fire('snb-db-v1');
    expect(onChange).toHaveBeenCalledTimes(1);
    fire('other');
    expect(onChange).toHaveBeenCalledTimes(1);
    fire(null);
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('다시 그려 콜백이 바뀌면 최신 콜백을 부르고, 사라지면 더 듣지 않는다', () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender, unmount } = renderHook(({ cb }) => useStorageChange('k', cb), { initialProps: { cb: first } });
    rerender({ cb: second });
    fire('k');
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
    unmount();
    fire('k');
    expect(second).toHaveBeenCalledTimes(1);
  });
});
