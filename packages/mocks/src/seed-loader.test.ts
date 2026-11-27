// @vitest-environment jsdom
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { loadSeed } from './seed-loader';

const SEED = { version: 20, swords: [], orders: [], addedIn: { 'sw-chiljido': 20 } };
const server = setupServer();
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  server.resetHandlers();
  vi.restoreAllMocks();
});
afterAll(() => server.close());

describe('loadSeed', () => {
  it('시드 JSON을 Fetch API 없이 axios(XHR)로 받는다', async () => {
    server.use(http.get('*/mock-seed.json', () => HttpResponse.json(SEED)));
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    await expect(loadSeed('/mock-seed.json')).resolves.toEqual(SEED);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('응답이 실패하면 상태 번호를 담아 오류로 알린다', async () => {
    server.use(http.get('*/mock-seed.json', () => new HttpResponse(null, { status: 503 })));
    await expect(loadSeed('/mock-seed.json')).rejects.toThrow('시드를 받지 못했습니다(503)');
  });

  it('모양이 다른 응답은 시드로 쓰지 않는다', async () => {
    server.use(http.get('*/mock-seed.json', () => HttpResponse.json({ version: '20', swords: {} })));
    await expect(loadSeed('/mock-seed.json')).rejects.toThrow('모양이 맞지 않습니다');
  });
});
