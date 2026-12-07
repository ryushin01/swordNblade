// 시드 JSON을 받는 함수가 실패·잘못된 모양을 오류로 알리는지 검사합니다.
// 테스트는 describe(묶음) 안의 it(한 가지 약속)으로 이루어지고, expect로 "이래야 한다"를 적습니다.
// @vitest-environment jsdom
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { loadSeed } from './seed-loader';

const SEED = { version: 20, swords: [], orders: [], addedIn: { 'sw-chiljido': 20 } };
const server = setupServer();
// 모든 테스트 전에 Mock 서버를 켭니다. 핸들러가 없는 요청이 나가면 오류로 알려 빠뜨린 주소를 바로 찾습니다.
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  server.resetHandlers();
  vi.restoreAllMocks();
});
// 다 끝나면 서버를 끕니다.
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
