// Zodios: axios 위에 "계약에 맞는 타입과 응답 검사"를 얹어 주는 라이브러리입니다. `api.getSwords()`처럼 계약의 이름으로 부를 수 있습니다.
import { Zodios, type ZodiosInstance, type ZodiosPlugin } from '@zodios/core';
// axios: HTTP 요청 라이브러리입니다. isAxiosError는 "axios가 던진 오류인지" 구분합니다.
import axios, { type AxiosInstance, isAxiosError } from 'axios';

// 계약과 그 타입입니다.
import { type SnbApi, snbApi } from './contract';
// 실패 응답 오류 클래스와 본문 해석 함수입니다.
import { ApiRequestError, readApiError } from './error';

/**
 * 네트워크 대신 요청에 답하는 fetch 모양의 함수입니다(서비스 워커를 쓸 수 없을 때의 페이지 안 Mock API).
 * `@snb/mocks/browser`의 InPageFetch와 같은 모양이며, 패키지끼리 서로를 불러오는 순환을 피하려고 여기서 따로 적습니다.
 */
export type InPageFetch = (input: URL | Request | string, init?: RequestInit) => Promise<Response>;

// 클라이언트를 만들 때 주는 선택 사항입니다.
export interface ApiClientOptions {
  // 요청마다 먼저 기다릴 일(브라우저 Mock API 시작)입니다.
  // InPageFetch를 돌려주면 그 요청은 axios의 fetch 어댑터로 그 함수에 넘겨 네트워크로 보내지 않습니다.
  prepare?: () => Promise<InPageFetch | void>;
  // 지금 로그인 토큰을 알려 주는 함수입니다. 있으면 Authorization: Bearer로 보냅니다.
  getToken?: () => string | null | undefined;
  // 토큰을 보냈는데 401을 받았을 때(로그인이 풀림) 부를 함수입니다.
  onUnauthorized?: () => void;
}

// 만들어진 클라이언트의 모양입니다.
export interface ApiClient {
  // 같은 사이트에 요청하는 axios 인스턴스입니다. 바이너리·모델 파일처럼 계약 밖의 파일도 이것으로 받습니다.
  // fetch처럼 타임아웃이 없고(0), 같은 사이트 요청이라 쿠키는 브라우저 기본대로 붙습니다(withCredentials는 다른 사이트용이라 끔).
  http: AxiosInstance;
  // Mock API 계약(contract.ts)을 따르는 Zodios 클라이언트입니다. 응답 모양을 zod로 검사합니다.
  api: ZodiosInstance<SnbApi>;
}

/**
 * API 클라이언트를 만듭니다. 쇼핑몰과 어드민이 각자의 설정(토큰 읽는 법 등)을 주고 하나씩 만들어 씁니다.
 */
export function createApiClient(options: ApiClientOptions = {}): ApiClient {
  // axios 인스턴스를 만듭니다.
  const http = axios.create({ timeout: 0, withCredentials: false });
  // 계약과 axios를 묶어 Zodios 클라이언트를 만듭니다.
  const api = new Zodios(snbApi, {
    axiosInstance: http,
    // 요청 본문은 타입으로만 맞추고 검사는 Mock 서버가 합니다(칸 오류 422를 그대로 받기 위해). 응답만 검사합니다.
    validate: 'response',
    transform: 'response',
  });
  // 모든 요청·응답·오류를 거치는 플러그인을 붙입니다.
  api.use(sessionPlugin(options));
  return { http, api };
}

/**
 * 요청 전: Mock API 준비와 로그인 토큰 붙이기. 응답 후: 204 맞추기. 오류: ApiRequestError로 바꾸기.
 */
function sessionPlugin({ prepare, getToken, onUnauthorized }: ApiClientOptions): ZodiosPlugin {
  return {
    name: 'snb-session',
    // 요청을 보내기 직전에 실행됩니다.
    request: async (_api, config) => {
      // Mock API가 켜질 때까지 기다립니다. `?.()`는 함수가 있을 때만 부릅니다.
      const inPage = await prepare?.();
      // 토큰이 있으면 Authorization 헤더를 더합니다.
      const token = getToken?.();
      const headers = { ...config.headers, ...(token ? { Authorization: `Bearer ${token}` } : {}) };
      // 서비스 워커가 정상이면 헤더만 더해 그대로 보냅니다.
      if (!inPage) return { ...config, headers };
      // 서비스 워커 없이 페이지 안에서 답하는 경우: 응답 처리(상태 검사, 오류 변환)는 axios가 그대로 합니다.
      // fetch 어댑터는 Request를 만들므로, 상대 주소를 받지 않는 환경(Node)에서도 되게 지금 문서의 출처를 붙입니다.
      return { ...config, headers, baseURL: globalThis.location.origin, adapter: 'fetch', env: { fetch: inPage } };
    },
    // 본문 없는 응답(204)은 axios가 빈 글자('')로 주므로 계약대로 undefined로 맞춥니다.
    response: async (_api, _config, response) =>
      response.status === 204 ? { ...response, data: undefined } : response,
    // 요청이 실패했을 때 실행됩니다.
    error: async (_api, _config, error) => {
      // 응답이 없으면(네트워크 오류, 요청 취소) axios 오류를 그대로 던집니다.
      if (!isAxiosError(error) || !error.response) throw error;
      const { status, data } = error.response;
      // 토큰을 보냈는데 401이면 로그인이 풀린 것이므로(Mock 데이터를 지운 경우 등) 화면이 로그인을 다시 받게 합니다.
      if (status === 401 && error.config?.headers.Authorization) onUnauthorized?.();
      // 실패 응답은 상태 코드와 본문을 담은 우리 오류로 바꿔 던집니다. 화면은 `instanceof ApiRequestError`로 구분합니다.
      throw new ApiRequestError(status, readApiError(data));
    },
  };
}
