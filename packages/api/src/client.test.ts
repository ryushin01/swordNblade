// API 클라이언트 테스트입니다. 토큰 붙이기, 오류 변환, 204 처리, 페이지 안 fetch 사용을 확인합니다.
import { http, HttpResponse } from 'msw';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { createDb, createHandlers, createInPageFetch } from '@snb/mocks';
import { createMockServer } from '@snb/mocks/node';

import { createApiClient } from './client';
import { ApiRequestError } from './error';

// jsdom에는 XMLHttpRequest가 있어 axios가 XHR로 요청합니다. Node용 Mock 서버(MSW)가 이 XHR 요청을 가로채는지 함께 봅니다.
const { server, db } = createMockServer();
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  server.resetHandlers();
  db.reset();
});
afterAll(() => server.close());

describe('createApiClient', () => {
  it('요청 전에 Mock API 준비를 기다리고, 응답을 계약 스키마로 읽는다', async () => {
    const order: string[] = [];
    const { api } = createApiClient({
      prepare: async () => {
        order.push('prepare');
      },
    });
    server.events.on('request:start', () => order.push('request'));
    const swords = await api.getSwords({ queries: { category: 'east' } });
    server.events.removeAllListeners();
    expect(order).toEqual(['prepare', 'request']);
    expect(swords.length).toBeGreaterThan(0);
    expect(swords.every((sword) => sword.category === 'east')).toBe(true);
  });

  it('준비가 페이지 안 fetch를 돌려주면 네트워크로 보내지 않고 그 함수가 답한다(서비스 워커를 못 쓸 때)', async () => {
    const inPage = createInPageFetch(createHandlers(createDb()));
    const calls: string[] = [];
    const network: string[] = [];
    server.events.on('request:start', ({ request }) => network.push(request.url));
    const { api } = createApiClient({
      prepare: async () => async (input, init) => {
        calls.push(input instanceof Request ? input.url : String(input));
        return inPage(input, init);
      },
      getToken: () => 'token-1',
    });
    const swords = await api.getSwords({ queries: { category: 'metal' } });
    // 없는 도검은 axios가 상태를 검사해 예전처럼 ApiRequestError(404)로 던집니다.
    const error = await api.getSword({ params: { slug: 'no-such-sword' } }).catch((caught: unknown) => caught);
    server.events.removeAllListeners();
    expect(swords).toHaveLength(35);
    expect(error).toBeInstanceOf(ApiRequestError);
    expect(error).toMatchObject({ status: 404 });
    expect(calls).toEqual([
      expect.stringContaining('/api/swords?category=metal'),
      expect.stringContaining('/api/swords/no-such-sword'),
    ]);
    expect(network).toEqual([]);
  });

  it('토큰이 있으면 Bearer로 보낸다', async () => {
    let authorization: string | null = null;
    server.use(
      http.get('*/api/auth/me', ({ request }) => {
        authorization = request.headers.get('Authorization');
        return HttpResponse.json({ id: 'u1', email: 'a@example.com', name: '가', createdAt: '2026-11-27' });
      }),
    );
    const { api } = createApiClient({ getToken: () => 'token-1' });
    await expect(api.getMe()).resolves.toEqual({
      id: 'u1',
      email: 'a@example.com',
      name: '가',
      createdAt: '2026-11-27',
    });
    expect(authorization).toBe('Bearer token-1');
  });

  it('오류 응답은 ApiError 본문을 담은 ApiRequestError로 던진다', async () => {
    server.use(
      http.post('*/api/orders', () =>
        HttpResponse.json({ message: '금액이 바뀌었습니다.', code: 'price-changed', total: 12_000 }, { status: 409 }),
      ),
    );
    const { api } = createApiClient();
    const error = await api
      .createOrder({
        destination: 'KR',
        customer: { name: '가', email: 'a@example.com', phone: '010', postalCode: '00000', address: '서울' },
        lines: [{ swordId: 'x', quantity: 1 }],
        paymentMethod: 'card',
        permitConfirmed: true,
      })
      .catch((cause: unknown) => cause);
    expect(error).toBeInstanceOf(ApiRequestError);
    expect(error).toMatchObject({ status: 409, message: '금액이 바뀌었습니다.', code: 'price-changed', total: 12_000 });
  });

  it('본문이 JSON이 아닌 오류는 기본 안내와 빈 칸 오류로 던진다', async () => {
    server.use(http.get('*/api/stats', () => new HttpResponse('Bad Gateway', { status: 502 })));
    const { api } = createApiClient();
    await expect(api.getStats()).rejects.toMatchObject({
      name: 'ApiRequestError',
      status: 502,
      message: '요청을 처리하지 못했습니다.',
      fields: {},
    });
  });

  it('토큰을 보냈는데 401이면 로그인이 풀렸다고 알리고, 토큰이 없으면 알리지 않는다', async () => {
    const onUnauthorized = vi.fn();
    let token: string | null = 'expired';
    const { api } = createApiClient({ getToken: () => token, onUnauthorized });
    await expect(api.getMe()).rejects.toMatchObject({ status: 401 });
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
    token = null;
    await expect(api.getMe()).rejects.toMatchObject({ status: 401 });
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('네트워크 오류는 ApiRequestError로 바꾸지 않는다', async () => {
    server.use(http.get('*/api/auth/me', () => HttpResponse.error()));
    const onUnauthorized = vi.fn();
    const { api } = createApiClient({ getToken: () => 'kept', onUnauthorized });
    const error = await api.getMe().catch((cause: unknown) => cause);
    expect(error).toBeInstanceOf(Error);
    expect(error).not.toBeInstanceOf(ApiRequestError);
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it('본문 없는 응답(204)은 undefined로 돌려준다', async () => {
    const { api } = createApiClient();
    await expect(api.logout(undefined)).resolves.toBeUndefined();
  });

  it('계약과 모양이 다른 응답은 거절한다', async () => {
    server.use(http.get('*/api/customs-config', () => HttpResponse.json({ updatedAt: 1 })));
    const { api } = createApiClient();
    await expect(api.getCustomsConfig()).rejects.toThrow();
  });

  it('원산지 한도(originLimits)를 일부 나라만 적은 관세 설정도 받는다', async () => {
    const { api } = createApiClient();
    const config = await api.getCustomsConfig();
    const limited = config.countries.find((country) => country.originLimits !== undefined);
    // 시드는 한 나라에 원산지 한도를 하나만 둡니다(모든 나라를 다 적지 않음).
    expect(limited?.originLimits).toEqual({ US: 200 });
  });

  it('FormData(사진)를 그대로 보내 주소를 받는다', async () => {
    let contentType: string | null = null;
    let body = '';
    server.use(
      http.post('*/api/images', async ({ request }) => {
        contentType = request.headers.get('Content-Type');
        body = await request.text();
        return HttpResponse.json({ url: '/api/images/1' }, { status: 201 });
      }),
    );
    const form = new FormData();
    form.append('file', new Blob(['x'], { type: 'image/jpeg' }), 'photo.jpg');
    const { api } = createApiClient();
    await expect(api.uploadImage(form)).resolves.toEqual({ url: '/api/images/1' });
    // JSON으로 바꾸지 않고 경계값이 붙은 multipart로 보낸다(파일 이름 포함).
    expect(contentType).toMatch(/^multipart\/form-data; boundary=/);
    expect(body).toContain('filename="photo.jpg"');
  });
});
