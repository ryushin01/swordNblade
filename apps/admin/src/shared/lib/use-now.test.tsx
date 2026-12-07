// 분 단위 '지금' 훅 테스트입니다. 가짜 타이머로 시간을 넘겨 분이 바뀌면 다시 그리는지 봅니다.
import { act, renderHook } from '@testing-library/react';

import { useNow } from './use-now';

describe('useNow (어드민)', () => {
  afterEach(() => vi.useRealTimers());

  it('지금을 분 단위로 주고, 분이 바뀌면 다시 그린다', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-27T12:00:30Z'));
    const { result, unmount } = renderHook(() => useNow());
    expect(result.current).toBe(new Date('2026-11-27T12:00:00Z').getTime());
    act(() => vi.advanceTimersByTime(30_000));
    expect(result.current).toBe(new Date('2026-11-27T12:01:00Z').getTime());
    act(() => vi.advanceTimersByTime(60_000));
    expect(result.current).toBe(new Date('2026-11-27T12:02:00Z').getTime());
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
