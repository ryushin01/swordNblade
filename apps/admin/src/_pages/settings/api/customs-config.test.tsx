import { act, renderHook, screen, waitFor } from '@testing-library/react';

import { createMockServer } from '@snb/mocks/node';

import { createQueryWrapper } from '@/shared/lib/test';

import { useCustomsConfig, useSaveCustomsConfig } from './customs-config';

const SLOW = { timeout: 10_000 };

const { server, db } = createMockServer();
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  server.resetHandlers();
  db.reset();
});
afterAll(() => server.close());

// 시드 374점을 Mock 서버로 주고받아 부하가 큰 장비에서는 느리므로 넉넉히 기다립니다.
describe('관세·환율 설정 쿼리', { timeout: 30_000 }, () => {
  it('설정을 받고, 저장하면 알린 뒤 새 값을 다시 받는다', async () => {
    const { wrapper } = createQueryWrapper();
    const { result } = renderHook(() => ({ config: useCustomsConfig(), save: useSaveCustomsConfig() }), { wrapper });
    await waitFor(() => expect(result.current.config.data).toBeDefined(), SLOW);
    const config = result.current.config.data;
    if (!config) throw new Error('설정을 받지 못했습니다.');
    await act(() => result.current.save.mutateAsync({ ...config, shipping: { ...config.shipping, domestic: 20_000 } }));
    expect(await screen.findByText('관세·환율 설정을 저장했습니다.', {}, SLOW)).toBeInTheDocument();
    // 저장하면 쿼리를 새로 받아 바꾼 값과 새 저장 시각을 보여 줍니다.
    await waitFor(() => expect(result.current.config.data?.shipping.domestic).toBe(20_000), SLOW);
    expect(result.current.config.data?.updatedAt).not.toBe(config.updatedAt);
  });
});
