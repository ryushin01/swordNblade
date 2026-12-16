// 그려진 화면에서 요소를 찾는 도구입니다.
import { screen } from '@testing-library/react';
// 실제 사용자처럼 클릭합니다.
import userEvent from '@testing-library/user-event';
// 요청을 가로채는 MSW입니다.
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

// 번역 제공자로 감싸 그리는 도우미입니다.
import { renderWithProviders } from '@/shared/lib/test';

// 테스트 대상입니다.
import { IntroGate } from './intro-gate';
import { IntroStage } from './intro-stage';

// 모델 파일 요청(axios, jsdom에서는 XMLHttpRequest)이 실제 네트워크로 나가지 않게 MSW가 404로 답합니다(기본 검으로 돌아감).
const server = setupServer(http.get('*/models/*', () => new HttpResponse(null, { status: 404 })));
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterAll(() => server.close());

describe('IntroStage', () => {
  // 테스트마다 동작 줄이기가 꺼진 matchMedia를 준비하고 경고 출력을 막습니다.
  beforeEach(() => {
    window.matchMedia = (query) => ({ matches: false, media: query }) as MediaQueryList;
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  it('누르지 않아도 바로 3D 검을 불러오고, WebGL을 쓸 수 없으면(jsdom) 안내를 보여 준다', async () => {
    renderWithProviders(<IntroStage onEnter={() => {}} />);
    // 제목은 바로 보입니다.
    expect(screen.getByRole('heading', { level: 1, name: /^Sword & Blade/ })).toBeInTheDocument();
    // 무대·모델 코드(axios·Zodios 포함)를 처음 불러오는 데 기본 대기(1초)보다 오래 걸릴 수 있어 넉넉히 기다립니다.
    // jsdom에는 WebGL이 없어 "보여 줄 수 없음" 안내가 떠야 합니다.
    expect(
      await screen.findByText('이 브라우저에서는 3D 검을 보여 줄 수 없습니다.', {}, { timeout: 10_000 }),
    ).toBeInTheDocument();
  });

  it('3D를 불러오는 중에도 쇼핑몰 입장하기 버튼을 쓸 수 있다', async () => {
    const user = userEvent.setup();
    const onEnter = vi.fn();
    renderWithProviders(<IntroStage onEnter={onEnter} />);
    // 아직 불러오는 중이어도,
    expect(screen.getByRole('status')).toHaveTextContent('불러오는 중');
    // 입장 버튼은 눌립니다.
    await user.click(screen.getByRole('button', { name: '쇼핑몰 입장하기' }));
    expect(onEnter).toHaveBeenCalledOnce();
  });

  it('로고 아래에 "진열대로" 안내 문구를 보여 주지 않는다', () => {
    renderWithProviders(<IntroStage onEnter={() => {}} />);
    // 이슈 #111에 따라 지운 캡션 문구가 다시 나타나지 않는지 확인합니다.
    expect(screen.queryByText('마음에 드는 한 자루를 고르세요. 그리고 진열대로.')).not.toBeInTheDocument();
  });

  it('영어(/en) 인트로에도 짝이 되는 영어 안내 문구를 보여 주지 않는다', () => {
    renderWithProviders(<IntroStage onEnter={() => {}} />, { locale: 'en' });
    // 인트로가 영어로 그려졌는지 입장 버튼으로 먼저 확인합니다(빈 화면이라 통과하는 일을 막습니다).
    expect(screen.getByRole('button', { name: 'Enter the shop' })).toBeInTheDocument();
    // 이슈 #111에 따라 영어 캡션도 함께 지웠으므로 나타나지 않아야 합니다.
    expect(screen.queryByText('Pick the one that calls to you. Then step up to the case.')).not.toBeInTheDocument();
  });
});

describe('IntroGate', () => {
  // 테스트마다 입장 쿠키를 지우고(max-age=0), 스크롤 함수를 가짜로 바꿉니다.
  beforeEach(() => {
    document.cookie = 'snb-intro-entered=; max-age=0; path=/';
    window.matchMedia = (query) => ({ matches: false, media: query }) as MediaQueryList;
    window.scrollTo = vi.fn();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  it('인트로 동안에는 목록을 그리지 않고, 입장하면 목록이 나타나 제목에 초점이 가며 입장을 기억한다', async () => {
    const user = userEvent.setup();
    // 목록 역할을 하는 제목 하나를 children으로 넘깁니다.
    renderWithProviders(
      <IntroGate>
        <h1 id="wall-title" tabIndex={-1}>
          검의 회랑
        </h1>
      </IntroGate>,
    );
    // 입장 전에는 목록이 그려지지 않습니다.
    expect(screen.queryByRole('heading', { name: '검의 회랑' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '쇼핑몰 입장하기' }));

    // 입장하면 목록 제목이 나타나 초점을 받고,
    const title = screen.getByRole('heading', { level: 1, name: '검의 회랑' });
    expect(title).toHaveFocus();
    // 인트로는 사라지며 입장 쿠키가 남습니다.
    expect(screen.queryByRole('button', { name: '쇼핑몰 입장하기' })).not.toBeInTheDocument();
    expect(document.cookie).toContain('snb-intro-entered=1');
  });
});
