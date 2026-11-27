import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';

import { SEED_SWORDS } from '@snb/mocks';
import { createMockServer } from '@snb/mocks/node';

import { renderWithProviders } from '@/shared/lib/test';

import { SwordDetail } from './sword-detail';

// API 요청은 axios(jsdom에서는 XMLHttpRequest)로 나가고, Node용 Mock 서버(MSW)가 가로챕니다.
const { server } = createMockServer();
const ssangsudo = SEED_SWORDS.find((sword) => sword.slug === 'ssangsudo');

beforeAll(() => server.listen({ onUnhandledFrame: 'bypass' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

// 상세는 부조 SVG가 커서 렌더가 오래 걸리므로(부하가 큰 장비) 넉넉히 기다립니다.
describe('SwordDetail', { timeout: 30_000 }, () => {
  it('Mock API에서 다시 받지 못해도 서버가 먼저 그린 상세를 지우지 않고, 다시 받을 수 있게 알린다', async () => {
    server.use(http.get('*/api/swords/ssangsudo', () => HttpResponse.error()));
    renderWithProviders(<SwordDetail slug="ssangsudo" initialSword={ssangsudo} />);
    expect(await screen.findByRole('button', { name: '다시 시도' }, { timeout: 10_000 })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('도검 정보를 불러오지 못했습니다');
    expect(screen.getByRole('heading', { level: 1, name: '쌍수도' })).toBeInTheDocument();
  });

  it('어드민이 지워 404가 오면 서버가 그린 상세 대신 없다고 알린다', async () => {
    server.use(http.get('*/api/swords/ssangsudo', () => HttpResponse.json({ message: '없음' }, { status: 404 })));
    renderWithProviders(<SwordDetail slug="ssangsudo" initialSword={ssangsudo} />);
    expect(
      await screen.findByRole('heading', { level: 1, name: '찾는 도검이 벽에 없습니다' }, { timeout: 10_000 }),
    ).toBeInTheDocument();
  });
});
