// 어드민 전용 주소가 로그인 없이는 막히고, 데모 계정으로 로그인하면 열리는지 검사합니다.
// 테스트는 describe(묶음) 안의 it(한 가지 약속)으로 이루어지고, expect로 "이래야 한다"를 적습니다.
import { setupServer } from 'msw/node';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { ADMIN_DEMO_ACCOUNT } from './admin-handlers';
import { createHandlers } from './handlers';
import { createDb } from './seed-bundle';

const BASE = 'http://localhost';
const server = setupServer(...createHandlers(createDb(), { requireAdmin: true }));

// 모든 테스트 전에 Mock 서버를 켭니다. 핸들러가 없는 요청이 나가면 오류로 알려 빠뜨린 주소를 바로 찾습니다.
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
// 다 끝나면 서버를 끕니다.
afterAll(() => server.close());

describe('어드민 권한', () => {
  it('로그인하지 않으면 어드민 API를 막고, 쇼핑몰 공개 API는 그대로 둔다', async () => {
    expect((await fetch(`${BASE}/api/users`)).status).toBe(401);
    expect((await fetch(`${BASE}/api/orders`)).status).toBe(401);
    expect((await fetch(`${BASE}/api/stats`)).status).toBe(401);
    expect((await fetch(`${BASE}/api/swords`)).status).toBe(200);
  });

  it('데모 계정으로 로그인하면 쓸 수 있고, 틀리면 401이다', async () => {
    const login = (password: string) =>
      fetch(`${BASE}/api/admin/login`, { method: 'POST', body: JSON.stringify({ ...ADMIN_DEMO_ACCOUNT, password }) });
    expect((await login('nope')).status).toBe(401);
    const { token } = (await (await login(ADMIN_DEMO_ACCOUNT.password)).json()) as { token: string };
    const response = await fetch(`${BASE}/api/users`, { headers: { Authorization: `Bearer ${token}` } });
    expect(response.status).toBe(200);
  });
});
