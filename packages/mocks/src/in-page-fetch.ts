// getResponse: 서비스 워커 없이 핸들러 목록에 직접 "이 요청에 뭐라고 답할래?" 하고 묻는 MSW 함수입니다.
import { getResponse, type RequestHandler } from 'msw';

/**
 * 서비스 워커 없이 페이지 안에서 Mock API에 묻는 fetch 모양의 함수입니다.
 * `@snb/api` 클라이언트가 이것을 받으면 axios의 fetch 어댑터로 요청을 넘겨, 네트워크로 나가지 않고 같은 핸들러가 답합니다.
 */
export type InPageFetch = (input: URL | Request | string, init?: RequestInit) => Promise<Response>;

/**
 * 핸들러에 바로 묻는 fetch를 만듭니다.
 * 상대 주소는 지금 문서 주소를 기준으로 풀고, 맞는 핸들러가 없으면 Mock 서버처럼 404 JSON으로 답합니다.
 */
export function createInPageFetch(handlers: RequestHandler[]): InPageFetch {
  return async (input, init) => {
    // 받은 값을 Request 객체로 맞춥니다. 글자·URL이면 지금 주소를 기준으로 절대 주소를 만듭니다.
    const request =
      input instanceof Request ? new Request(input, init) : new Request(new URL(input, globalThis.location.href), init);
    // 핸들러에 묻습니다. 맞는 핸들러가 없으면 undefined입니다.
    const response = await getResponse(handlers, request);
    return response ?? Response.json({ message: '없는 API 경로입니다.' }, { status: 404 });
  };
}
