import { renderToString } from 'react-dom/server';
// act: 타이머를 돌린 뒤 React가 화면을 다시 그릴 때까지 기다리게 합니다. renderHook: 훅만 따로 돌려 봅니다.
import { act, renderHook } from '@testing-library/react';

import { useMinuteNow } from './use-minute-now';

describe('useMinuteNow', () => {
  // 가짜 시계를 쓴 테스트 뒤에는 진짜 시계로 되돌립니다.
  afterEach(() => vi.useRealTimers());

  it('지금을 분 단위로 주고, 분이 바뀌면 다시 그리며, 사라지면 타이머를 멈춘다', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-27T12:00:30Z'));
    const { result, unmount } = renderHook(() => useMinuteNow());
    expect(result.current).toBe(new Date('2026-11-27T12:00:00Z').getTime());
    act(() => vi.advanceTimersByTime(30_000));
    expect(result.current).toBe(new Date('2026-11-27T12:01:00Z').getTime());
    act(() => vi.advanceTimersByTime(60_000));
    expect(result.current).toBe(new Date('2026-11-27T12:02:00Z').getTime());
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('서버가 그릴 때는 받은 시각(serverNow)을 분 단위로 쓰고, 없으면 그때의 시계를 쓴다', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-27T12:00:30Z'));
    const Probe = ({ serverNow }: { serverNow?: number }) => <p>{useMinuteNow(serverNow)}</p>;
    const given = new Date('2026-01-01T00:00:45Z').getTime();
    expect(renderToString(<Probe serverNow={given} />)).toContain(String(new Date('2026-01-01T00:00:00Z').getTime()));
    expect(renderToString(<Probe />)).toContain(String(new Date('2026-11-27T12:00:00Z').getTime()));
  });
});
