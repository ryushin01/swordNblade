// Mock DB·핸들러·페이지 안 fetch를 만드는 함수들입니다(테스트는 번들 크기와 무관하므로 묶음 전체를 가져와도 됩니다).
import { createDb, createHandlers, createInPageFetch } from '@snb/mocks';
// Node에서 도는 MSW 서버를 만듭니다. 테스트의 HTTP 요청을 가로채 Mock API가 답합니다.
import { createMockServer } from '@snb/mocks/node';

// 테스트 대상입니다.
import { api, setApiAuthToken } from './client';

// 브라우저 Mock API 시작(ensureMockApi)을 흉내 냅니다. 테스트 환경은 NEXT_PUBLIC_API_MOCKING=off라 켤 때만 바꿉니다.
// vi.fn()은 "불렸는지, 무엇으로 불렸는지"를 기록하는 가짜 함수입니다.
const startMockApi = vi.fn();
// vi.mock은 모듈을 통째로 가짜로 바꿉니다. 여기서는 동적 import('@snb/mocks/browser')가 이 가짜를 받습니다.
vi.mock('@snb/mocks/browser', () => ({ startMockApi }));

// 테스트용 Mock 서버를 만듭니다.
const { server } = createMockServer();
// 모든 테스트 전에 서버를 켭니다. 처리하지 못한 요청이 있으면 오류로 알립니다.
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
// 테스트 하나가 끝날 때마다 상태를 처음으로 되돌려, 테스트끼리 영향을 주지 않게 합니다.
afterEach(() => {
  server.resetHandlers();
  server.events.removeAllListeners();
  startMockApi.mockReset();
  setApiAuthToken(null);
  vi.unstubAllEnvs();
});
// 모두 끝나면 서버를 끕니다.
afterAll(() => server.close());

// 시드 374점을 Mock 서버로 주고받아 부하가 큰 장비에서는 느리므로 넉넉히 기다립니다.
describe('쇼핑몰 API 클라이언트', { timeout: 30_000 }, () => {
  it('NEXT_PUBLIC_API_MOCKING=off면 Mock API를 켜지 않고 바로 요청한다', async () => {
    // 재료(metal) 분류만 요청합니다.
    const swords = await api.getSwords({ queries: { category: 'metal' } });
    expect(swords).toHaveLength(35);
    // 끄라는 설정이므로 Mock API를 켜지 않아야 합니다.
    expect(startMockApi).not.toHaveBeenCalled();
  });

  it('브라우저에서는 첫 요청 전에 쇼핑몰 시드로 Mock API를 한 번만 켜고, 토큰을 붙인다', async () => {
    // 이 테스트에서만 환경 변수를 'on'으로 바꿉니다(afterEach의 unstubAllEnvs가 되돌립니다).
    vi.stubEnv('NEXT_PUBLIC_API_MOCKING', 'on');
    // 서비스 워커가 정상이라 페이지 안 fetch가 필요 없는 경우(undefined)를 흉내 냅니다.
    startMockApi.mockResolvedValue(undefined);
    // 요청에 붙은 Authorization 헤더를 받아 둘 변수입니다.
    let authorization: string | null = null;
    // Mock 서버가 요청을 받을 때마다 헤더를 기록합니다.
    server.events.on('request:start', ({ request }) => {
      authorization = request.headers.get('Authorization');
    });
    // 로그인 토큰을 알려 준 뒤 두 번 요청합니다.
    setApiAuthToken('token-1');
    await api.getSwords();
    await api.getSwords();
    // 두 번 요청해도 Mock API는 한 번만 켜져야 합니다.
    expect(startMockApi).toHaveBeenCalledTimes(1);
    expect(startMockApi).toHaveBeenCalledWith({ storageKey: 'snb-db-v1', seedUrl: '/mock-seed.json' });
    // 토큰이 'Bearer 토큰' 모양으로 붙었는지 확인합니다.
    expect(authorization).toBe('Bearer token-1');
  });

  it('서비스 워커를 못 써 페이지 안 fetch가 오면 네트워크로 보내지 않는다', async () => {
    vi.stubEnv('NEXT_PUBLIC_API_MOCKING', 'on');
    // 모듈 변수(mockReady)가 앞 테스트에서 채워졌으므로, 모듈을 새로 불러와 처음 상태로 시작합니다.
    vi.resetModules();
    const fresh = await import('./client');
    // 서비스 워커를 못 쓰는 경우: 페이지 안에서 답하는 fetch 함수가 옵니다.
    startMockApi.mockResolvedValue(createInPageFetch(createHandlers(createDb())));
    // 네트워크로 나간 요청 주소를 모읍니다.
    const network: string[] = [];
    server.events.on('request:start', ({ request }) => network.push(request.url));
    // 페이지 안 fetch가 답했으므로 결과는 그대로 옵니다.
    await expect(fresh.api.getSwords({ queries: { category: 'metal' } })).resolves.toHaveLength(35);
    // 네트워크로는 한 건도 나가지 않아야 합니다(오프라인에서도 동작).
    expect(network).toEqual([]);
  });

  it('Mock API를 켜지 못하면 실패로 알리고, 다음 요청에서 다시 켠다', async () => {
    vi.stubEnv('NEXT_PUBLIC_API_MOCKING', 'on');
    vi.resetModules();
    const fresh = await import('./client');
    // 첫 번째는 실패, 두 번째는 성공하도록 가짜 함수를 준비합니다.
    startMockApi.mockRejectedValueOnce(new Error('시드 없음')).mockResolvedValueOnce(undefined);
    // 첫 요청은 실패를 그대로 알립니다.
    await expect(fresh.api.getSwords()).rejects.toThrow('시드 없음');
    // 다음 요청은 다시 켜서 성공합니다.
    await expect(fresh.api.getSwords()).resolves.not.toHaveLength(0);
    expect(startMockApi).toHaveBeenCalledTimes(2);
  });
});
