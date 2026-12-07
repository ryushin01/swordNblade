// createApiClient: Mock API 계약(주소·요청·응답 모양)을 아는 HTTP 클라이언트를 만들어 주는 공장 함수입니다.
// InPageFetch: 서비스 워커를 못 쓸 때 "페이지 안에서 대신 답해 주는 fetch 함수"의 타입입니다(type만 가져오므로 번들에 남지 않습니다).
import { createApiClient, type InPageFetch } from '@snb/api';

// SITE: 저장소 키 같은 사이트 공통 설정값 모음입니다.
import { SITE } from '../config';

// Mock API를 켜는 작업(Promise)을 모듈 변수에 한 번만 담아 둡니다.
// 요청이 동시에 여러 개 나가도 모두 "같은 Promise"를 기다리므로 Mock API는 한 번만 켜집니다.
let mockReady: Promise<InPageFetch | undefined> | null = null;
// 로그인 토큰도 모듈 변수에 둡니다. React 상태가 아니므로 값이 바뀌어도 화면을 다시 그리지 않습니다.
let authToken: string | null = null;

/**
 * 로그인 세션 토큰을 API 클라이언트에 알려 줍니다.
 * entities/session이 로그인·복원·로그아웃 때 부르고, 이후 모든 요청의 Authorization 헤더에 이 토큰이 붙습니다.
 */
export function setApiAuthToken(token: string | null) {
  // 다음 요청부터 쓰이도록 모듈 변수만 바꿉니다.
  authToken = token;
}

/**
 * 첫 요청 전에 브라우저 Mock API(MSW)를 켭니다. 이 프로젝트는 백엔드가 없어서 브라우저가 서버 역할까지 합니다.
 * 테스트처럼 Node용 Mock 서버를 따로 쓰는 환경에서는 NEXT_PUBLIC_API_MOCKING=off로 끕니다.
 */
async function ensureMockApi(): Promise<InPageFetch | undefined> {
  // 서버 렌더링 중(window 없음)이거나 끄라는 설정이면 아무것도 하지 않습니다.
  if (typeof window === 'undefined' || process.env.NEXT_PUBLIC_API_MOCKING === 'off') return undefined;
  // 아직 켜는 중이 아니면 지금 켭니다.
  if (!mockReady) {
    // import()는 "필요해진 순간에" 파일을 내려받는 동적 import입니다.
    // 덕분에 무거운 Mock 코드(도검 시드 포함)가 첫 화면 번들에 들어가지 않습니다.
    mockReady = import('@snb/mocks/browser').then(({ startMockApi }) =>
      // storageKey: Mock DB를 저장할 localStorage 키, seedUrl: 처음 채울 시드 데이터 주소입니다.
      startMockApi({ storageKey: SITE.mockStorageKey, seedUrl: '/mock-seed.json' }),
    );
  }
  try {
    // 서비스 워커를 쓸 수 있으면 undefined가, 못 쓰면 페이지 안에서 답하는 함수가 옵니다(@snb/mocks/browser).
    return await mockReady;
  } catch (error) {
    // 켜지 못했으면 실패한 Promise를 버려서, 다음 요청이 처음부터 다시 시도하게 합니다.
    mockReady = null;
    // 오류는 숨기지 않고 요청한 쪽(TanStack Query 등)에 그대로 전합니다.
    throw error;
  }
}

/**
 * api: Mock API 계약(@snb/api)을 따르는 Zodios 클라이언트입니다. `api.getSwords()`처럼 부르면 응답 모양까지 검사해 주고,
 *      실패 응답은 ApiRequestError로 던집니다.
 * http: 같은 axios 인스턴스입니다. 3D 모델처럼 계약 밖의 파일을 받을 때 씁니다(Mock API를 기다리지 않음).
 *
 * prepare: 요청마다 먼저 실행할 준비 함수(여기서는 Mock API 켜기)입니다.
 * getToken: 요청마다 최신 토큰을 읽는 함수입니다. 값 대신 함수를 넘겨야 로그인 뒤 바뀐 토큰이 반영됩니다.
 */
export const { api, http } = createApiClient({ prepare: ensureMockApi, getToken: () => authToken });
