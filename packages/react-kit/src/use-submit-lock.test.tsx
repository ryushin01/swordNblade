import { renderHook } from '@testing-library/react';

import { useSubmitLock } from './use-submit-lock';

describe('useSubmitLock', () => {
  it('처음에는 잠글 수 있고, 잠긴 동안에는 다시 잠글 수 없다', () => {
    const { result } = renderHook(() => useSubmitLock());
    expect(result.current.isLocked()).toBe(false);
    expect(result.current.acquire()).toBe(true);
    expect(result.current.isLocked()).toBe(true);
    // 같은 프레임의 두 번째 클릭에 해당합니다.
    expect(result.current.acquire()).toBe(false);
  });

  it('풀면 다시 잠글 수 있다', () => {
    const { result } = renderHook(() => useSubmitLock());
    result.current.acquire();
    result.current.release();
    expect(result.current.acquire()).toBe(true);
  });

  it('다시 그려도 같은 잠금 객체를 준다', () => {
    const { result, rerender } = renderHook(() => useSubmitLock());
    const first = result.current;
    first.acquire();
    rerender();
    expect(result.current).toBe(first);
    expect(result.current.acquire()).toBe(false);
  });
});
