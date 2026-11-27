import { createApiClient, type InPageFetch } from '@snb/api';

import { SITE } from '../config';

let mockReady: Promise<InPageFetch | undefined> | null = null;
let authToken: string | null = null;

/** 로그인 세션 토큰. entities/session이 로그인·복원·로그아웃 때 알려 줍니다. */
export function setApiAuthToken(token: string | null) {
  authToken = token;
}

/**
 * 브라우저에서는 첫 요청 전에 Mock API(MSW)를 켭니다.
 * 테스트처럼 Node용 Mock 서버를 따로 쓰는 환경에서는 NEXT_PUBLIC_API_MOCKING=off로 끕니다.
 */
async function ensureMockApi(): Promise<InPageFetch | undefined> {
  if (typeof window === 'undefined' || process.env.NEXT_PUBLIC_API_MOCKING === 'off') return undefined;
  if (!mockReady) {
    mockReady = import('@snb/mocks/browser').then(({ startMockApi }) =>
      startMockApi({ storageKey: SITE.mockStorageKey, seedUrl: '/mock-seed.json' }),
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

/**
 * api: Mock API 계약(@snb/api)을 따르는 Zodios 클라이언트. 실패 응답은 ApiRequestError로 던집니다.
 * http: 같은 axios 인스턴스. 3D 모델처럼 계약 밖의 파일을 받을 때 씁니다(Mock API를 기다리지 않음).
 */
export const { api, http } = createApiClient({ prepare: ensureMockApi, getToken: () => authToken });
