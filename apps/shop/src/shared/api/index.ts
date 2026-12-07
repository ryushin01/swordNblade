// 이 파일은 shared/api 슬라이스의 "공개 API"입니다. 다른 폴더는 `@/shared/api`로만 가져오고, 안쪽 파일 경로는 모릅니다.
// 그래서 나중에 안쪽 구조를 바꿔도 이 파일만 맞추면 됩니다(FSD 규칙).

// api·http: HTTP 클라이언트, setApiAuthToken: 로그인 토큰을 클라이언트에 알려 주는 함수입니다.
export { api, http, setApiAuthToken } from './client';
// ApiRequestError: API가 실패 응답(4xx·5xx)을 주면 던지는 오류 클래스입니다. 화면이 `instanceof`로 구분합니다.
export { ApiRequestError } from '@snb/api';
