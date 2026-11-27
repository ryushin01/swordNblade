import { createDb, createHandlers, createInPageFetch } from '@snb/mocks';
import { createMockServer } from '@snb/mocks/node';

import { api, setApiAuthToken } from './client';

// 브라우저 Mock API 시작(ensureMockApi)을 흉내 냅니다. 테스트 환경은 NEXT_PUBLIC_API_MOCKING=off라 켤 때만 바꿉니다.
const startMockApi = vi.fn();
vi.mock('@snb/mocks/browser', () => ({ startMockApi }));

const { server } = createMockServer();
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  server.resetHandlers();
  server.events.removeAllListeners();
  startMockApi.mockReset();
  setApiAuthToken(null);
  vi.unstubAllEnvs();
});
afterAll(() => server.close());

// 시드 374점을 Mock 서버로 주고받아 부하가 큰 장비에서는 느리므로 넉넉히 기다립니다.
describe('쇼핑몰 API 클라이언트', { timeout: 30_000 }, () => {
  it('NEXT_PUBLIC_API_MOCKING=off면 Mock API를 켜지 않고 바로 요청한다', async () => {
    const swords = await api.getSwords({ queries: { category: 'metal' } });
    expect(swords).toHaveLength(35);
    expect(startMockApi).not.toHaveBeenCalled();
  });

  it('브라우저에서는 첫 요청 전에 쇼핑몰 시드로 Mock API를 한 번만 켜고, 토큰을 붙인다', async () => {
    vi.stubEnv('NEXT_PUBLIC_API_MOCKING', 'on');
    startMockApi.mockResolvedValue(undefined);
    let authorization: string | null = null;
    server.events.on('request:start', ({ request }) => {
      authorization = request.headers.get('Authorization');
    });
    setApiAuthToken('token-1');
    await api.getSwords();
    await api.getSwords();
    expect(startMockApi).toHaveBeenCalledTimes(1);
    expect(startMockApi).toHaveBeenCalledWith({ storageKey: 'snb-db-v1', seedUrl: '/mock-seed.json' });
    expect(authorization).toBe('Bearer token-1');
  });

  it('서비스 워커를 못 써 페이지 안 fetch가 오면 네트워크로 보내지 않는다', async () => {
    vi.stubEnv('NEXT_PUBLIC_API_MOCKING', 'on');
    vi.resetModules();
    const fresh = await import('./client');
    startMockApi.mockResolvedValue(createInPageFetch(createHandlers(createDb())));
    const network: string[] = [];
    server.events.on('request:start', ({ request }) => network.push(request.url));
    await expect(fresh.api.getSwords({ queries: { category: 'metal' } })).resolves.toHaveLength(35);
    expect(network).toEqual([]);
  });

  it('Mock API를 켜지 못하면 실패로 알리고, 다음 요청에서 다시 켠다', async () => {
    vi.stubEnv('NEXT_PUBLIC_API_MOCKING', 'on');
    vi.resetModules();
    const fresh = await import('./client');
    startMockApi.mockRejectedValueOnce(new Error('시드 없음')).mockResolvedValueOnce(undefined);
    await expect(fresh.api.getSwords()).rejects.toThrow('시드 없음');
    await expect(fresh.api.getSwords()).resolves.not.toHaveLength(0);
    expect(startMockApi).toHaveBeenCalledTimes(2);
  });
});
