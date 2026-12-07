// act·fireEvent: 스크롤 이벤트를 일으키고 화면에 반영시킬 때 씁니다.
import { act, fireEvent, screen, within } from '@testing-library/react';
// 실제 사용자처럼 클릭합니다.
import userEvent from '@testing-library/user-event';

// 번역 제공자로 감싸 그리는 도우미입니다.
import { renderWithProviders } from '@/shared/lib/test';

// 테스트 대상입니다.
import { HeaderAutoHide } from './header-auto-hide';
import { SiteHeader } from './site-header';

/**
 * jsdom에는 <dialog>의 showModal·close가 없어 열림 상태(open 속성)와 close 이벤트만 흉내 냅니다.
 */
function stubDialog() {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
}

describe('SiteHeader', () => {
  // 테스트마다 dialog 흉내와, 동작 줄이기가 꺼진 matchMedia를 준비합니다(jsdom에는 matchMedia도 없습니다).
  beforeEach(() => {
    stubDialog();
    window.matchMedia = (query) => ({ matches: false, media: query }) as MediaQueryList;
  });

  it('가운데 로고가 첫 화면 링크이고, 찜·계정·장바구니는 이름으로 찾을 수 있다', () => {
    renderWithProviders(<SiteHeader />);
    // <header>는 'banner' 역할로 찾습니다.
    const header = screen.getByRole('banner');
    // 머리글 안의 링크들을 이름으로 찾아 주소를 확인합니다. 로그인 전이라 계정 자리에는 '로그인'이 보입니다.
    expect(within(header).getByRole('link', { name: /Sword & Blade/ })).toHaveAttribute('href', '/');
    expect(within(header).getByRole('link', { name: /찜 목록/ })).toHaveAttribute('href', '/wishlist');
    expect(within(header).getByRole('link', { name: '로그인' })).toHaveAttribute('href', '/login');
    expect(within(header).getByRole('link', { name: /장바구니/ })).toHaveAttribute('href', '/cart');
  });

  it('메뉴 버튼으로 서랍을 열고, 닫으면 버튼으로 초점이 돌아온다', async () => {
    const user = userEvent.setup();
    renderWithProviders(<SiteHeader />);
    // [메뉴] 버튼은 화면 낭독기 이름('메뉴 열기')으로 찾습니다.
    const open = screen.getByRole('button', { name: '메뉴 열기' });
    // 처음에는 닫혀 있습니다.
    expect(open).toHaveAttribute('aria-expanded', 'false');
    await user.click(open);
    // 누르면 열림 상태가 됩니다.
    expect(open).toHaveAttribute('aria-expanded', 'true');
    // 열린 서랍을 대화상자 역할과 이름으로 찾습니다.
    const drawer = screen.getByRole('dialog', { name: '쇼핑몰 메뉴' });
    // 서랍 안의 분류 링크와 비교 링크를 확인합니다.
    expect(within(drawer).getByRole('link', { name: '동양 도검' })).toHaveAttribute('href', '/?category=east');
    expect(within(drawer).getByRole('link', { name: '도검 비교' })).toHaveAttribute('href', '/compare');
    // 닫기 버튼을 누르면,
    await user.click(within(drawer).getByRole('button', { name: '메뉴 닫기' }));
    // 닫힘 상태가 되고 초점이 [메뉴] 버튼으로 돌아옵니다.
    expect(open).toHaveAttribute('aria-expanded', 'false');
    expect(open).toHaveFocus();
  });
});

describe('HeaderAutoHide', () => {
  // 스크롤 위치를 바꾸고 scroll 이벤트를 일으키는 도우미입니다. jsdom은 실제로 스크롤하지 않아 값을 직접 바꿉니다.
  const scrollTo = (y: number) => {
    Object.defineProperty(window, 'scrollY', { value: y, configurable: true });
    act(() => {
      fireEvent.scroll(window);
    });
  };

  // 테스트마다 동작 줄이기를 끄고 스크롤 위치를 0으로 되돌립니다.
  beforeEach(() => {
    window.matchMedia = (query) => ({ matches: false, media: query }) as MediaQueryList;
    Object.defineProperty(window, 'scrollY', { value: 0, configurable: true });
  });

  it('아래로 스크롤하면 머리글을 숨기고, 위로 올리면 다시 보인다', () => {
    // 머리글 역할을 할 빈 <header>와 테스트 대상을 함께 그립니다.
    const { container } = renderWithProviders(
      <>
        <header id="h" />
        <HeaderAutoHide targetId="h" />
      </>,
    );
    const header = container.querySelector('#h')!;
    // 아래로 400px 내리면 숨김 표시가 붙고,
    scrollTo(400);
    expect(header).toHaveAttribute('data-hidden');
    // 위로 올리면 표시가 사라집니다.
    scrollTo(300);
    expect(header).not.toHaveAttribute('data-hidden');
  });

  it('동작 줄이기를 켜면 숨기지 않는다', () => {
    // 동작 줄이기가 켜진 환경입니다.
    window.matchMedia = (query) => ({ matches: true, media: query }) as MediaQueryList;
    const { container } = renderWithProviders(
      <>
        <header id="h" />
        <HeaderAutoHide targetId="h" />
      </>,
    );
    // 스크롤해도 숨기지 않아야 합니다.
    scrollTo(400);
    expect(container.querySelector('#h')).not.toHaveAttribute('data-hidden');
  });
});
