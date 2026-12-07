// http: "이 주소·메서드의 요청이 오면 이렇게 답한다"를 적는 MSW 도구, HttpResponse: 응답을 만드는 도구입니다.
import { http, HttpResponse } from 'msw';

// 어드민 데모 계정입니다.
import { ADMIN_DEMO_ACCOUNT } from './admin-account';
// 세션 유지 기간과 만료 검사 함수입니다.
import { ADMIN_SESSION_TTL_MS, isFreshSession } from './sessions';

// DB와 어드민 세션의 타입입니다.
import type { AdminSession, Db } from './db';

/**
 * 만료되지 않은 어드민 세션만 남깁니다. 만료를 두기 전의 토큰 문자열도 버립니다.
 */
const freshAdminSessions = (sessions: Array<AdminSession | string> | undefined): AdminSession[] =>
  (sessions ?? []).filter(
    // `session is AdminSession`은 타입 가드입니다. filter를 지나면 배열의 타입이 AdminSession[]로 좁혀집니다.
    (session): session is AdminSession =>
      typeof session === 'object' && isFreshSession(session.createdAt, ADMIN_SESSION_TTL_MS),
  );

/**
 * 요청이 어드민 로그인 상태인지 봅니다. Authorization 헤더의 토큰이 살아 있는 세션에 있어야 합니다.
 */
export function isAdmin(db: Db, request: Request): boolean {
  // "Bearer 토큰" 모양에서 앞의 "Bearer "를 떼어 토큰만 남깁니다.
  const token = request.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
  return Boolean(token && freshAdminSessions(db.read().adminSessions).some((session) => session.token === token));
}

/**
 * 어드민 로그인·로그아웃 핸들러를 만듭니다. wait는 응답을 일부러 늦추는 함수입니다.
 */
export function createAdminHandlers(db: Db, wait: () => Promise<unknown>) {
  return [
    // 로그인: 주소 앞의 `*`는 "어느 출처든"이라는 뜻입니다.
    http.post('*/api/admin/login', async ({ request }) => {
      await wait();
      // 본문이 JSON이 아니면 null로 둡니다.
      const body = (await request.json().catch(() => null)) as { email?: string; password?: string } | null;
      // 데모 계정과 다르면 401(인증 실패)로 답합니다.
      if (body?.email !== ADMIN_DEMO_ACCOUNT.email || body.password !== ADMIN_DEMO_ACCOUNT.password) {
        return HttpResponse.json({ message: '이메일 또는 비밀번호가 맞지 않습니다.' }, { status: 401 });
      }
      // 추측할 수 없는 무작위 토큰을 만듭니다.
      const token = crypto.randomUUID();
      // 새 세션을 더하면서 만료된 세션은 지워 저장값이 끝없이 늘지 않게 합니다.
      db.write((state) => ({
        ...state,
        adminSessions: [...freshAdminSessions(state.adminSessions), { token, createdAt: new Date().toISOString() }],
      }));
      return HttpResponse.json({ token });
    }),

    // 로그아웃: 이 토큰의 세션을 지웁니다.
    http.post('*/api/admin/logout', async ({ request }) => {
      await wait();
      const token = request.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
      db.write((state) => ({
        ...state,
        adminSessions: freshAdminSessions(state.adminSessions).filter((session) => session.token !== token),
      }));
      // 204는 "성공했고 돌려줄 내용은 없다"는 뜻입니다.
      return new HttpResponse(null, { status: 204 });
    }),
  ];
}

// 예전처럼 이 파일에서도 데모 계정을 가져갈 수 있게 다시 내보냅니다.
export { ADMIN_DEMO_ACCOUNT } from './admin-account';
