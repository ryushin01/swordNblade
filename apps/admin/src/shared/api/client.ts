import { createApiClient, type InPageFetch } from '@snb/api';

import { SITE } from '../config';
import { getAdminToken, setAdminToken } from '../lib/admin-session';

let mockReady: Promise<InPageFetch | undefined> | null = null;

/**
 * Mock API 계약(@snb/api)을 따르는 Zodios 클라이언트(api)와 그 axios 인스턴스(http).
 * 토큰을 보냈는데 401이면(Mock 데이터를 지운 경우 등) 토큰을 지워 로그인 화면으로 돌려보냅니다.
 */
export const { api, http } = createApiClient({
  prepare: ensureMockApi,
  getToken: getAdminToken,
  onUnauthorized: () => setAdminToken(null),
});

/**
 * 쇼핑몰 주소의 /admin에서 열렸으면 쇼핑몰과 같은 워커(/mockServiceWorker.js)를 함께 씁니다.
 * 어드민만 따로 열렸으면(로컬 개발, 단독 주소) 루트에 워커가 없으므로 basePath 아래 워커를 씁니다.
 */
async function findServiceWorker(): Promise<{ serviceWorkerUrl: string; serviceWorkerScope?: string }> {
  const shared = '/mockServiceWorker.js';
  try {
    await http.head(shared);
    return { serviceWorkerUrl: shared };
  } catch {
    // 응답이 실패(404 등)했거나 네트워크 오류면 아래 경로를 씁니다.
  }
  // 범위를 /admin으로 넓혀 끝 슬래시 없는 /admin(대시보드)도 맡게 합니다(Service-Worker-Allowed 헤더 필요).
  return { serviceWorkerUrl: `${SITE.basePath}/mockServiceWorker.js`, serviceWorkerScope: SITE.basePath };
}

/**
 * 브라우저에서는 첫 요청 전에 Mock API(MSW)를 켭니다.
 * 테스트처럼 Node용 Mock 서버를 따로 쓰는 환경에서는 NEXT_PUBLIC_API_MOCKING=off로 끕니다.
 */
async function ensureMockApi(): Promise<InPageFetch | undefined> {
  if (typeof window === 'undefined' || process.env.NEXT_PUBLIC_API_MOCKING === 'off') return undefined;
  if (!mockReady) {
    mockReady = Promise.all([import('@snb/mocks/browser'), findServiceWorker()]).then(([{ startMockApi }, worker]) =>
      startMockApi({ storageKey: SITE.mockStorageKey, seedUrl: '/admin/mock-seed.json', ...worker }),
    );
  }
  try {
    // 서비스 워커를 못 쓰면 페이지 안에서 답하는 함수가 옵니다(@snb/mocks/browser).
    return await mockReady;
  } catch (error) {
    // 시작하지 못했으면 다음 요청에서 다시 시도하도록 비웁니다.
    mockReady = null;
    throw error;
  }
}
