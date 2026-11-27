import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

import { renderWithProviders } from '@/shared/lib/test';

import { IntroStage } from './intro-stage';

// 모델 파일 요청(axios, jsdom에서는 XMLHttpRequest)이 실제 네트워크로 나가지 않게 MSW가 404로 답합니다(기본 검으로 돌아감).
const server = setupServer(http.get('*/models/*', () => new HttpResponse(null, { status: 404 })));
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterAll(() => server.close());

describe('IntroStage', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    window.matchMedia = (query) => ({ matches: false, media: query }) as MediaQueryList;
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  it('입구에는 입장하기와 바로 목록 보기가 있고, 둘 다 키보드로 쓸 수 있다', () => {
    renderWithProviders(<IntroStage />);
    expect(screen.getByRole('button', { name: '입장하기' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '바로 목록 보기' })).toHaveAttribute('href', '#collection');
    expect(screen.getByText('Sword & Blade', { selector: '.sr-only' })).toBeInTheDocument();
  });

  it('WebGL을 쓸 수 없으면(jsdom) 안내를 보여 주고, 입장했다는 기록을 남긴다', async () => {
    const user = userEvent.setup();
    renderWithProviders(<IntroStage />);
    await user.click(screen.getByRole('button', { name: '입장하기' }));
    // 무대·모델 코드(axios·Zodios 포함)를 처음 불러오는 데 기본 대기(1초)보다 오래 걸릴 수 있어 넉넉히 기다립니다.
    expect(
      await screen.findByText('이 브라우저에서는 3D 검을 보여 줄 수 없습니다.', {}, { timeout: 10_000 }),
    ).toBeInTheDocument();
    expect(window.sessionStorage.getItem('snb-intro-entered')).toBe('1');
  });

  it('이미 입장한 탭이면 입구를 건너뛴다', async () => {
    window.sessionStorage.setItem('snb-intro-entered', '1');
    renderWithProviders(<IntroStage />);
    expect(screen.queryByRole('button', { name: '입장하기' })).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getByText('이 브라우저에서는 3D 검을 보여 줄 수 없습니다.')).toBeInTheDocument());
  });
});
