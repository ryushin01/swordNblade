import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderWithProviders } from '@/shared/lib/test';

import { IntroStage } from './intro-stage';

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
    expect(await screen.findByText('이 브라우저에서는 3D 검을 보여 줄 수 없습니다.')).toBeInTheDocument();
    expect(window.sessionStorage.getItem('snb-intro-entered')).toBe('1');
  });

  it('이미 입장한 탭이면 입구를 건너뛴다', async () => {
    window.sessionStorage.setItem('snb-intro-entered', '1');
    renderWithProviders(<IntroStage />);
    expect(screen.queryByRole('button', { name: '입장하기' })).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getByText('이 브라우저에서는 3D 검을 보여 줄 수 없습니다.')).toBeInTheDocument());
  });
});
