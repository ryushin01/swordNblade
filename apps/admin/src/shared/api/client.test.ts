import { http as mswHttp, HttpResponse } from 'msw';

import { createMockServer } from '@snb/mocks/node';

import { getAdminToken, setAdminToken } from '../lib/admin-session';
import { api } from './client';

// 브라우저 Mock API 시작을 흉내 냅니다. 테스트 환경은 NEXT_PUBLIC_API_MOCKING=off라 켤 때만 바꿉니다.
const startMockApi = vi.fn();
vi.mock('@snb/mocks/browser', () => ({ startMockApi }));

const { server } = createMockServer();
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  server.resetHandlers();
  startMockApi.mockReset();
  setAdminToken(null);
  vi.unstubAllEnvs();
  vi.resetModules();
});
afterAll(() => server.close());

// 시드 374점을 Mock 서버로 주고받아 부하가 큰 장비에서는 느리므로 넉넉히 기다립니다.
describe('어드민 API 클라이언트', { timeout: 30_000 }, () => {
  it('토큰을 Bearer로 보내고, 그 토큰이 401을 받으면 지워 로그인 화면으로 돌려보낸다', async () => {
    let authorization: string | null = null;
    server.use(
      mswHttp.get('*/api/stats', ({ request }) => {
        authorization = request.headers.get('Authorization');
        return HttpResponse.json({ message: '어드민 로그인이 필요합니다.' }, { status: 401 });
      }),
    );
    setAdminToken('expired');
    await expect(api.getStats()).rejects.toMatchObject({ status: 401 });
    expect(authorization).toBe('Bearer expired');
    expect(getAdminToken()).toBeNull();
  });

  it('쇼핑몰 주소의 /admin에서 열리면 쇼핑몰의 워커(/mockServiceWorker.js)를 함께 쓴다', async () => {
    vi.stubEnv('NEXT_PUBLIC_API_MOCKING', 'on');
    server.use(mswHttp.head('*/mockServiceWorker.js', () => new HttpResponse(null, { status: 200 })));
    startMockApi.mockResolvedValue(undefined);
    const fresh = await import('./client');
    await fresh.api.getSwords();
    expect(startMockApi).toHaveBeenCalledWith({
      storageKey: 'snb-db-v1',
      seedUrl: '/admin/mock-seed.json',
      serviceWorkerUrl: '/mockServiceWorker.js',
    });
  });

  it('어드민만 따로 열리면(루트에 워커 없음) /admin 아래 워커를 /admin 범위로 쓰고, 실패하면 다음 요청에서 다시 켠다', async () => {
    vi.stubEnv('NEXT_PUBLIC_API_MOCKING', 'on');
    server.use(mswHttp.head('*/mockServiceWorker.js', () => new HttpResponse(null, { status: 404 })));
    startMockApi.mockRejectedValueOnce(new Error('시드 없음')).mockResolvedValueOnce(undefined);
    const fresh = await import('./client');
    await expect(fresh.api.getSwords()).rejects.toThrow('시드 없음');
    await fresh.api.getSwords();
    expect(startMockApi).toHaveBeenCalledTimes(2);
    expect(startMockApi).toHaveBeenLastCalledWith({
      storageKey: 'snb-db-v1',
      seedUrl: '/admin/mock-seed.json',
      serviceWorkerUrl: '/admin/mockServiceWorker.js',
      serviceWorkerScope: '/admin',
    });
  });
});
