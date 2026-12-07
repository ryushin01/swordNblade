// screen: 화면에서 찾기, within: 특정 요소 안에서만 찾기.
import { screen, within } from '@testing-library/react';

// 번역 제공자로 감싸 그리는 도우미입니다.
import { renderWithProviders } from '@/shared/lib/test';

// 테스트 대상입니다.
import { LocaleLinks, LocaleSwitch } from './locale-switch';

describe('LocaleSwitch', () => {
  it('언어마다 그 언어로 쓴 링크를 두고, 지금 언어를 aria-current로 알린다', () => {
    renderWithProviders(<LocaleSwitch />);
    // 이름이 '언어'인 내비게이션을 찾습니다.
    const nav = screen.getByRole('navigation', { name: '언어' });
    // 그 안에서 두 언어 링크를 이름으로 찾습니다.
    const korean = within(nav).getByRole('link', { name: '한국어' });
    const english = within(nav).getByRole('link', { name: 'English' });
    // 지금 언어(한국어)에만 aria-current가 붙습니다.
    expect(korean).toHaveAttribute('aria-current', 'true');
    expect(korean).toHaveAttribute('lang', 'ko');
    expect(english).not.toHaveAttribute('aria-current');
    // 영어 링크는 영어 주소(/en)를 가리킵니다.
    expect(english).toHaveAttribute('hrefLang', 'en');
    expect(english).toHaveAttribute('href', '/en');
  });

  it('서버 HTML용 링크(LocaleLinks)는 검색 조건 없이 같은 모양으로 그린다', () => {
    // 먼저 LocaleSwitch를 그려 HTML을 기억해 두고 화면에서 뗍니다.
    const switchView = renderWithProviders(<LocaleSwitch />);
    const withQuery = switchView.container.innerHTML;
    switchView.unmount();
    // 그다음 LocaleLinks를 그립니다.
    const { container } = renderWithProviders(<LocaleLinks />);
    // 같은 링크 글자와 구조여야 hydrate 뒤에 머리글 폭이 바뀌지 않습니다.
    expect(container.innerHTML).toBe(withQuery);
    expect(screen.getByRole('link', { name: 'English' })).toHaveAttribute('href', '/en');
  });

  it('검색 조건을 받으면 언어를 바꿔도 그대로 붙인다', () => {
    // 검색 조건을 직접 넘깁니다.
    renderWithProviders(<LocaleLinks query={{ q: '쌍수도', sort: 'price-desc' }} />);
    // 한글 검색어는 주소에 맞게 부호화되어 붙습니다.
    expect(screen.getByRole('link', { name: 'English' })).toHaveAttribute(
      'href',
      `/en?q=${encodeURIComponent('쌍수도')}&sort=price-desc`,
    );
  });
});
