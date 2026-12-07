// 주문 목록·상태 변경 훅 테스트입니다.
import { act, renderHook, screen, waitFor } from '@testing-library/react';

import { createMockServer } from '@snb/mocks/node';

import { createQueryWrapper } from '@/shared/lib/test';

import { useOrders, useUpdateOrderStatus } from './queries';

const SLOW = { timeout: 10_000 };

// Mock 서버를 켜고, 테스트마다 되돌리고, 끝나면 끕니다.
const { server, db } = createMockServer();
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  server.resetHandlers();
  db.reset();
});
afterAll(() => server.close());

// 시드 374점을 Mock 서버로 주고받아 부하가 큰 장비에서는 느리므로 넉넉히 기다립니다.
describe('어드민 주문 쿼리', { timeout: 30_000 }, () => {
  // 상태를 바꾸면 성공 알림이 뜨고 목록이 새 상태로 다시 오는지 봅니다.
  it('주문 목록을 받고, 상태를 바꾸면 알린 뒤 목록을 새로 받는다', async () => {
    const { wrapper } = createQueryWrapper();
    const { result } = renderHook(() => ({ orders: useOrders(), update: useUpdateOrderStatus() }), { wrapper });
    await waitFor(() => expect(result.current.orders.data?.length).toBeGreaterThan(0), SLOW);
    await act(() => result.current.update.mutateAsync({ id: 'SNB-20261103-0002', status: 'preparing' }));
    expect(await screen.findByText('주문 상태를 바꿨습니다.', {}, SLOW)).toBeInTheDocument();
    await waitFor(
      () =>
        expect(result.current.orders.data?.find((order) => order.id === 'SNB-20261103-0002')?.status).toBe('preparing'),
      SLOW,
    );
  });
});
