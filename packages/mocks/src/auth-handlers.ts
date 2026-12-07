// MSW의 핸들러·응답 도구입니다.
import { http, HttpResponse } from 'msw';

// 취소 가능 여부, 이메일·비밀번호 규칙, 회원 타입입니다. 규칙을 도메인 패키지에 두어 화면과 Mock 서버가 같은 기준으로 검사합니다.
import { canCustomerCancel, EMAIL_RULE, PASSWORD_RULE, type User } from '@snb/domain';

// 어드민 로그인 여부를 보는 함수입니다.
import { isAdmin } from './admin-handlers';
// 주문 취소(재고 되돌리기)와 주문 키를 빼는 함수입니다.
import { cancelOrderInState, withoutAccessKey } from './order-stock';
// 세션 만료 검사와 회원 세션 유지 기간입니다.
import { isFreshSession, USER_SESSION_TTL_MS } from './sessions';

// DB·세션·저장되는 회원의 타입입니다.
import type { Db, Session, StoredUser } from './db';

// 회원 가입 요청 본문입니다.
export interface SignupBody {
  name: string;
  email: string;
  password: string;
}

// 로그인 요청 본문입니다.
export interface LoginBody {
  email: string;
  password: string;
}

// 가입·로그인 응답입니다. 토큰과 회원 정보를 함께 줍니다.
export interface AuthResponse {
  token: string;
  user: User;
}

/**
 * Mock이라도 비밀번호를 평문으로 두지 않고 이메일을 소금으로 SHA-256 해시를 남깁니다.
 * 소금(salt)은 같은 비밀번호라도 사람마다 다른 해시가 나오게 섞는 값입니다.
 */
export async function hashPassword(email: string, password: string): Promise<string> {
  // 글자를 바이트로 바꿉니다. 이메일은 소문자로 맞춰 대소문자가 달라도 같은 해시가 나오게 합니다.
  const data = new TextEncoder().encode(`${email.toLowerCase()}:${password}`);
  // 브라우저의 Web Crypto API로 해시를 계산합니다(비동기).
  const digest = await crypto.subtle.digest('SHA-256', data);
  // 바이트를 두 자리 16진수 글자로 바꿔 이어 붙입니다.
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * 어드민 회원 목록의 한 줄입니다. 회원 정보에 주문 수가 더해집니다.
 */
export interface AdminUser extends User {
  orderCount: number;
}

// 응답에 실을 회원 정보만 고릅니다. 비밀번호 해시와 찜 목록은 넣지 않습니다.
const publicUser = (user: StoredUser): User => ({
  id: user.id,
  email: user.email,
  name: user.name,
  createdAt: user.createdAt,
  ...(user.avatarUrl ? { avatarUrl: user.avatarUrl } : {}),
});

/**
 * `Authorization: Bearer <token>` 헤더에서 로그인한 회원을 찾습니다.
 */
export function findSessionUser(db: Db, request: Request): StoredUser | undefined {
  const token = request.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return undefined;
  const state = db.read();
  const session = state.sessions?.find((item) => item.token === token);
  // 만료된 세션은 없는 것으로 봅니다(화면은 401을 받아 로그아웃 상태가 됨).
  if (!session || !isFreshSession(session.createdAt, USER_SESSION_TTL_MS)) return undefined;
  return state.users?.find((user) => user.id === session.userId);
}

/**
 * 회원 인증·내 정보 핸들러를 만듭니다.
 * wait는 응답을 늦추는 함수, requireAdmin은 어드민 전용 주소에 로그인을 요구할지입니다(테스트는 기본으로 끔).
 */
export function createAuthHandlers(
  db: Db,
  wait: () => Promise<unknown> = () => Promise.resolve(),
  requireAdmin = false,
) {
  // 401 응답을 만드는 도우미입니다.
  const unauthorized = () => HttpResponse.json({ message: '로그인이 필요합니다.' }, { status: 401 });

  // 세션을 만들어 저장하고 가입·로그인 응답을 만듭니다.
  const startSession = (user: StoredUser): AuthResponse => {
    const session: Session = { token: crypto.randomUUID(), userId: user.id, createdAt: new Date().toISOString() };
    // 새 세션을 더하면서 만료된 세션은 지워 저장값이 끝없이 늘지 않게 합니다.
    db.write((state) => ({
      ...state,
      sessions: [
        ...(state.sessions ?? []).filter((item) => isFreshSession(item.createdAt, USER_SESSION_TTL_MS)),
        session,
      ],
    }));
    return { token: session.token, user: publicUser(user) };
  };

  return [
    // 프로필 사진 바꾸기: null이면 지우고, 주소면 우리 사진 저장소(/api/images/)의 것만 받습니다.
    http.put('*/api/me/profile', async ({ request }) => {
      await wait();
      const user = findSessionUser(db, request);
      if (!user) return unauthorized();
      const body = (await request.json().catch(() => null)) as { avatarUrl?: unknown } | null;
      const avatarUrl = body?.avatarUrl;
      // 바깥 주소를 프로필 사진으로 넣지 못하게 막습니다.
      if (avatarUrl !== null && !(typeof avatarUrl === 'string' && avatarUrl.startsWith('/api/images/'))) {
        return HttpResponse.json({ message: '프로필 사진 주소가 맞지 않습니다.' }, { status: 400 });
      }
      // 복사본을 고칩니다. 지울 때는 속성 자체를 없앱니다.
      const updated: StoredUser = { ...user };
      if (avatarUrl) updated.avatarUrl = avatarUrl;
      else delete updated.avatarUrl;
      db.write((state) => ({ ...state, users: state.users?.map((item) => (item.id === user.id ? updated : item)) }));
      return HttpResponse.json(publicUser(updated));
    }),

    // 찜 목록 읽기
    http.get('*/api/me/wishlist', async ({ request }) => {
      await wait();
      const user = findSessionUser(db, request);
      return user ? HttpResponse.json(user.wishlist ?? []) : unauthorized();
    }),

    // 찜 목록 저장: 글자 배열만 받습니다.
    http.put('*/api/me/wishlist', async ({ request }) => {
      await wait();
      const user = findSessionUser(db, request);
      if (!user) return unauthorized();
      const body = (await request.json().catch(() => null)) as unknown;
      if (!Array.isArray(body) || !body.every((id) => typeof id === 'string')) {
        return HttpResponse.json({ message: '찜 목록 형식이 맞지 않습니다.' }, { status: 400 });
      }
      // Set으로 중복을 없앱니다.
      const wishlist = [...new Set(body as string[])];
      db.write((state) => ({
        ...state,
        users: state.users?.map((item) => (item.id === user.id ? { ...item, wishlist } : item)),
      }));
      return HttpResponse.json(wishlist);
    }),

    // 내 주문 취소
    http.post<{ id: string }>('*/api/me/orders/:id/cancel', async ({ params, request }) => {
      await wait();
      const user = findSessionUser(db, request);
      if (!user) return unauthorized();
      // 다른 회원의 주문은 있는지도 알리지 않습니다(403이 아니라 404).
      const order = db.read().orders.find((item) => item.id === params.id && item.userId === user.id);
      if (!order) return HttpResponse.json({ message: '주문을 찾을 수 없습니다.' }, { status: 404 });
      // 출고된 뒤에는 취소할 수 없습니다(409).
      if (!canCustomerCancel(order.status))
        return HttpResponse.json({ message: '출고된 주문은 취소할 수 없습니다.' }, { status: 409 });
      // 주문을 취소 상태로 바꾸고 재고를 되돌립니다. write는 바뀐 새 상태를 돌려줍니다.
      const next = db.write((state) => cancelOrderInState(state, order, 'customer'));
      const cancelled = next.orders.find((item) => item.id === params.id);
      // 주문 키를 뺀 주문을 답으로 줍니다.
      return HttpResponse.json(cancelled && withoutAccessKey(cancelled));
    }),

    // 어드민 회원 목록: 비밀번호 해시는 내보내지 않습니다.
    http.get('*/api/users', async ({ request }) => {
      await wait();
      if (requireAdmin && !isAdmin(db, request)) return unauthorized();
      // users가 없는 예전 데이터면 빈 배열로 둡니다(구조 분해 기본값).
      const { users = [], orders } = db.read();
      const list: AdminUser[] = users.map((user) => ({
        ...publicUser(user),
        orderCount: orders.filter((order) => order.userId === user.id).length,
      }));
      return HttpResponse.json(list);
    }),

    // 회원 가입
    http.post('*/api/auth/signup', async ({ request }) => {
      await wait();
      // 본문이 JSON이 아니면 빈 객체로 둡니다. Partial은 "모든 속성이 없을 수도 있다"는 타입입니다.
      const body = (await request.json().catch(() => ({}))) as Partial<SignupBody>;
      const name = body.name?.trim() ?? '';
      const email = body.email?.trim().toLowerCase() ?? '';
      // 칸별 오류를 모읍니다. 값은 문구가 아니라 오류 종류이고, 문구는 화면이 언어에 맞춰 고릅니다.
      const fields: Record<string, string> = {};
      if (!name) fields.name = 'name';
      if (!EMAIL_RULE.test(email)) fields.email = 'email';
      if (!PASSWORD_RULE.test(body.password ?? '')) fields.password = 'password';
      // 오류가 하나라도 있으면 422로 칸별 오류를 알립니다.
      if (Object.keys(fields).length > 0) {
        return HttpResponse.json({ message: '입력 내용을 확인해 주세요.', fields }, { status: 422 });
      }
      // 이미 가입한 이메일이면 409로 알립니다.
      if (db.read().users?.some((user) => user.email === email)) {
        return HttpResponse.json({ message: '이미 가입한 이메일입니다.', fields: { email: 'taken' } }, { status: 409 });
      }
      const user: StoredUser = {
        id: `u-${crypto.randomUUID()}`,
        email,
        name,
        createdAt: new Date().toISOString(),
        // 위에서 비밀번호 규칙을 통과했으므로 값이 있습니다(`!`는 "undefined가 아니다"라는 표시).
        passwordHash: await hashPassword(email, body.password!),
      };
      db.write((state) => ({ ...state, users: [...(state.users ?? []), user] }));
      return HttpResponse.json(startSession(user), { status: 201 });
    }),

    // 로그인
    http.post('*/api/auth/login', async ({ request }) => {
      await wait();
      const body = (await request.json().catch(() => ({}))) as Partial<LoginBody>;
      const email = body.email?.trim().toLowerCase() ?? '';
      const user = db.read().users?.find((item) => item.email === email);
      // 이메일이 있는지 알려 주지 않도록 "없는 이메일"과 "틀린 비밀번호"에 같은 안내를 씁니다.
      if (!user || user.passwordHash !== (await hashPassword(email, body.password ?? ''))) {
        return HttpResponse.json({ message: '이메일 또는 비밀번호가 맞지 않습니다.' }, { status: 401 });
      }
      return HttpResponse.json(startSession(user));
    }),

    // 로그아웃: 이 토큰의 세션을 지웁니다.
    http.post('*/api/auth/logout', async ({ request }) => {
      const token = request.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
      db.write((state) => ({ ...state, sessions: (state.sessions ?? []).filter((item) => item.token !== token) }));
      return new HttpResponse(null, { status: 204 });
    }),

    // 내 정보: 토큰이 살아 있는지 확인하는 데도 씁니다.
    http.get('*/api/auth/me', async ({ request }) => {
      await wait();
      const user = findSessionUser(db, request);
      return user ? HttpResponse.json(publicUser(user)) : unauthorized();
    }),

    // 내 주문 목록: 최신순으로, 주문 키는 빼고 줍니다.
    http.get('*/api/me/orders', async ({ request }) => {
      await wait();
      const user = findSessionUser(db, request);
      if (!user) return unauthorized();
      const orders = db
        .read()
        .orders.filter((order) => order.userId === user.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      return HttpResponse.json(orders.map(withoutAccessKey));
    }),
  ];
}
