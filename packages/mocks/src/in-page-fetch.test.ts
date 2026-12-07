// 서비스 워커 없이 페이지 안에서 답하는 fetch가 같은 핸들러로 답하는지 검사합니다.
// 테스트는 describe(묶음) 안의 it(한 가지 약속)으로 이루어지고, expect로 "이래야 한다"를 적습니다.
// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';

import { createHandlers } from './handlers';
import { createInPageFetch } from './in-page-fetch';
import { createDb } from './seed-bundle';

// 서비스 워커를 쓸 수 없을 때 페이지 안에서 핸들러에 바로 묻는 fetch입니다. 네트워크 없이 Mock 서버와 같은 답을 줘야 합니다.
describe('createInPageFetch', () => {
  const inPage = createInPageFetch(createHandlers(createDb()));

  it('상대 주소를 지금 문서 주소로 풀어 핸들러가 답한다', async () => {
    const response = await inPage('/api/swords?category=metal');
    expect(response.status).toBe(200);
    const swords: unknown = await response.json();
    expect(Array.isArray(swords) && swords.length).toBe(35);
  });

  it('Request로 받은 요청도 본문과 함께 넘긴다', async () => {
    const response = await inPage(
      new Request('http://localhost/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({ email: 'admin@example.com', password: 'demo1234' }),
      }),
    );
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toHaveProperty('token');
  });

  it('맞는 핸들러가 없으면 404 JSON으로 답한다', async () => {
    const response = await inPage(new URL('http://localhost/api/no-such-route'));
    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({ message: '없는 API 경로입니다.' });
  });
});
