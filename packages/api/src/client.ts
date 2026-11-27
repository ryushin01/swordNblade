import { Zodios, type ZodiosInstance, type ZodiosPlugin } from '@zodios/core';
import axios, { type AxiosInstance, isAxiosError } from 'axios';

import { type SnbApi, snbApi } from './contract';
import { ApiRequestError, readApiError } from './error';

export interface ApiClientOptions {
  /** 요청마다 먼저 기다릴 일(브라우저 Mock API 시작). */
  prepare?: () => Promise<void>;
  /** 지금 로그인 토큰. 있으면 Authorization: Bearer로 보냅니다. */
  getToken?: () => string | null | undefined;
  /** 토큰을 보냈는데 401을 받았을 때(로그인이 풀림). */
  onUnauthorized?: () => void;
}

export interface ApiClient {
  /**
   * 같은 사이트에 요청하는 axios 인스턴스. 바이너리·모델 파일처럼 계약 밖의 파일도 이것으로 받습니다.
   * fetch처럼 타임아웃이 없고(0), 같은 사이트 요청이라 쿠키는 브라우저 기본대로 붙습니다(withCredentials는 다른 사이트용이라 끔).
   */
  http: AxiosInstance;
  /** Mock API 계약(contract.ts)을 따르는 Zodios 클라이언트. 응답 모양을 zod로 검사합니다. */
  api: ZodiosInstance<SnbApi>;
}

export function createApiClient(options: ApiClientOptions = {}): ApiClient {
  const http = axios.create({ timeout: 0, withCredentials: false });
  const api = new Zodios(snbApi, {
    axiosInstance: http,
    // 요청 본문은 타입으로만 맞추고 검사는 Mock 서버가 합니다(칸 오류 422를 그대로 받기 위해). 응답만 검사합니다.
    validate: 'response',
    transform: 'response',
  });
  api.use(sessionPlugin(options));
  return { http, api };
}

/** Mock API 준비, 로그인 토큰, 오류 응답을 ApiRequestError로 바꾸기 */
function sessionPlugin({ prepare, getToken, onUnauthorized }: ApiClientOptions): ZodiosPlugin {
  return {
    name: 'snb-session',
    request: async (_api, config) => {
      await prepare?.();
      const token = getToken?.();
      return { ...config, headers: { ...config.headers, ...(token ? { Authorization: `Bearer ${token}` } : {}) } };
    },
    // 본문 없는 응답(204)은 axios가 빈 글자('')로 주므로 계약대로 undefined로 맞춥니다.
    response: async (_api, _config, response) =>
      response.status === 204 ? { ...response, data: undefined } : response,
    error: async (_api, _config, error) => {
      // 응답이 없으면(네트워크 오류, 요청 취소) axios 오류를 그대로 던집니다.
      if (!isAxiosError(error) || !error.response) throw error;
      const { status, data } = error.response;
      // 토큰을 보냈는데 401이면 로그인이 풀린 것이므로(Mock 데이터를 지운 경우 등) 화면이 로그인을 다시 받게 합니다.
      if (status === 401 && error.config?.headers.Authorization) onUnauthorized?.();
      throw new ApiRequestError(status, readApiError(data));
    },
  };
}
