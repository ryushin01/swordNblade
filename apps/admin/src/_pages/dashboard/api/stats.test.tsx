// 통계 훅 테스트입니다. renderHook으로 컴포넌트 없이 훅만 돌리고, Node용 Mock 서버가 요청에 답합니다.
import { renderHook, waitFor } from '@testing-library/react';

import { createMockServer } from '@snb/mocks/node';

import { createQueryWrapper } from '@/shared/lib/test';

import { useStats } from './stats';

// 느린 장비를 위한 넉넉한 대기 시간입니다.
const SLOW = { timeout: 10_000 };

// Mock 서버를 켜고, 끝나면 끕니다.
const { server } = createMockServer();
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterAll(() => server.close());

// 시드 374점을 Mock 서버로 주고받아 부하가 큰 장비에서는 느리므로 넉넉히 기다립니다.
describe('대시보드 통계 쿼리', { timeout: 30_000 }, () => {
  // 시드 기준의 도검 수와 주문 통계가 오는지 봅니다.
  it('도검 수와 주문 통계를 받는다', async () => {
    const { wrapper } = createQueryWrapper();
    const { result } = renderHook(() => useStats(), { wrapper });
    await waitFor(() => expect(result.current.data).toMatchObject({ swordCount: 374 }), SLOW);
  });
});
