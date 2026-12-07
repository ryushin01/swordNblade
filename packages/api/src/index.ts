// @snb/api 패키지의 공개 API입니다. Mock API의 "계약"(주소·요청·응답 모양)과 그 계약을 아는 HTTP 클라이언트를 내보냅니다.
// API 클라이언트를 만드는 함수와 그 타입입니다.
export { type ApiClient, type ApiClientOptions, createApiClient, type InPageFetch } from './client';
// 계약(엔드포인트 목록)입니다.
export { type SnbApi, snbApi } from './contract';
// 실패 응답을 담는 오류 클래스와 오류 본문을 읽는 함수입니다.
export { type ApiErrorBody, ApiRequestError, readApiError } from './error';
// 앱이 axios를 직접 설치하지 않고도 타입을 쓸 수 있게 다시 내보냅니다.
export type { AxiosInstance, AxiosProgressEvent } from 'axios';
