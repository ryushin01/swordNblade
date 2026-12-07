// 그려진 화면에서 요소를 찾는 도구입니다.
import { screen } from '@testing-library/react';
// 특정 요청의 응답을 바꿀 때 씁니다.
import { http, HttpResponse } from 'msw';

// 실제 시드 도검입니다.
import { SEED_SWORDS } from '@snb/mocks';
// Node용 Mock 서버입니다.
import { createMockServer } from '@snb/mocks/node';

// 제공자로 감싸 그리는 도우미입니다.
import { renderWithProviders } from '@/shared/lib/test';

// 테스트 대상입니다.
import { SwordDetail } from './sword-detail';

// API 요청은 axios(jsdom에서는 XMLHttpRequest)로 나가고, Node용 Mock 서버(MSW)가 가로챕니다.
const { server } = createMockServer();
// 서버가 먼저 그린 것처럼 넘겨줄 쌍수도입니다.
const ssangsudo = SEED_SWORDS.find((sword) => sword.slug === 'ssangsudo');

// 서버를 켜고, 테스트마다 응답 규칙을 되돌리고, 끝나면 끕니다.
beforeAll(() => server.listen({ onUnhandledFrame: 'bypass' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

// 상세는 부조 SVG가 커서 렌더가 오래 걸리므로(부하가 큰 장비) 넉넉히 기다립니다.
describe('SwordDetail', { timeout: 30_000 }, () => {
  it('Mock API에서 다시 받지 못해도 서버가 먼저 그린 상세를 지우지 않고, 다시 받을 수 있게 알린다', async () => {
    // 도검 요청이 네트워크 오류로 끝나게 합니다.
    server.use(http.get('*/api/swords/ssangsudo', () => HttpResponse.error()));
    renderWithProviders(<SwordDetail slug="ssangsudo" initialSword={ssangsudo} />);
    // 다시 시도 버튼과 안내가 뜨지만,
    expect(await screen.findByRole('button', { name: '다시 시도' }, { timeout: 10_000 })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('도검 정보를 불러오지 못했습니다');
    // 서버가 그린 상세(제목)는 그대로 남아 있어야 합니다.
    expect(screen.getByRole('heading', { level: 1, name: '쌍수도' })).toBeInTheDocument();
  });

  it('어드민이 지워 404가 오면 서버가 그린 상세 대신 없다고 알린다', async () => {
    // 이번에는 404(지워진 도검)로 답하게 합니다.
    server.use(http.get('*/api/swords/ssangsudo', () => HttpResponse.json({ message: '없음' }, { status: 404 })));
    renderWithProviders(<SwordDetail slug="ssangsudo" initialSword={ssangsudo} />);
    // 서버가 그린 상세 대신 "없다"는 안내로 바뀝니다.
    expect(
      await screen.findByRole('heading', { level: 1, name: '찾는 도검이 벽에 없습니다' }, { timeout: 10_000 }),
    ).toBeInTheDocument();
  });
});
