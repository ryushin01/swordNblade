import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

import { renderWithProviders } from '@/shared/lib/test';

import { IntroGate } from './intro-gate';
import { IntroStage } from './intro-stage';

// 모델 파일 요청(axios, jsdom에서는 XMLHttpRequest)이 실제 네트워크로 나가지 않게 MSW가 404로 답합니다(기본 검으로 돌아감).
const server = setupServer(http.get('*/models/*', () => new HttpResponse(null, { status: 404 })));
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterAll(() => server.close());

describe('IntroStage', () => {
  beforeEach(() => {
    window.matchMedia = (query) => ({ matches: false, media: query }) as MediaQueryList;
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  it('누르지 않아도 바로 3D 검을 불러오고, WebGL을 쓸 수 없으면(jsdom) 안내를 보여 준다', async () => {
    renderWithProviders(<IntroStage onEnter={() => {}} />);
    expect(screen.getByRole('heading', { level: 1, name: /^Sword & Blade/ })).toBeInTheDocument();
    // 무대·모델 코드(axios·Zodios 포함)를 처음 불러오는 데 기본 대기(1초)보다 오래 걸릴 수 있어 넉넉히 기다립니다.
    expect(
      await screen.findByText('이 브라우저에서는 3D 검을 보여 줄 수 없습니다.', {}, { timeout: 10_000 }),
    ).toBeInTheDocument();
  });

  it('3D를 불러오는 중에도 쇼핑몰 입장하기 버튼을 쓸 수 있다', async () => {
    const user = userEvent.setup();
    const onEnter = vi.fn();
    renderWithProviders(<IntroStage onEnter={onEnter} />);
    expect(screen.getByRole('status')).toHaveTextContent('불러오는 중');
    await user.click(screen.getByRole('button', { name: '쇼핑몰 입장하기' }));
    expect(onEnter).toHaveBeenCalledOnce();
  });
});

describe('IntroGate', () => {
  beforeEach(() => {
    document.cookie = 'snb-intro-entered=; max-age=0; path=/';
    window.matchMedia = (query) => ({ matches: false, media: query }) as MediaQueryList;
    window.scrollTo = vi.fn();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  it('인트로 동안에는 목록을 그리지 않고, 입장하면 목록이 나타나 제목에 초점이 가며 입장을 기억한다', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <IntroGate>
        <h1 id="wall-title" tabIndex={-1}>
          검의 회랑
        </h1>
      </IntroGate>,
    );
    expect(screen.queryByRole('heading', { name: '검의 회랑' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '쇼핑몰 입장하기' }));

    const title = screen.getByRole('heading', { level: 1, name: '검의 회랑' });
    expect(title).toHaveFocus();
    expect(screen.queryByRole('button', { name: '쇼핑몰 입장하기' })).not.toBeInTheDocument();
    expect(document.cookie).toContain('snb-intro-entered=1');
  });
});
