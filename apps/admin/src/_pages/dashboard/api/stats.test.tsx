import { renderHook, waitFor } from '@testing-library/react';

import { createMockServer } from '@snb/mocks/node';

import { createQueryWrapper } from '@/shared/lib/test';

import { useStats } from './stats';

const SLOW = { timeout: 10_000 };

const { server } = createMockServer();
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterAll(() => server.close());

// 시드 374점을 Mock 서버로 주고받아 부하가 큰 장비에서는 느리므로 넉넉히 기다립니다.
describe('대시보드 통계 쿼리', { timeout: 30_000 }, () => {
  it('도검 수와 주문 통계를 받는다', async () => {
    const { wrapper } = createQueryWrapper();
    const { result } = renderHook(() => useStats(), { wrapper });
    await waitFor(() => expect(result.current.data).toMatchObject({ swordCount: 374 }), SLOW);
  });
});
