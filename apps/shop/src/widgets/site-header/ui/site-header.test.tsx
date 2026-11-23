import { act, fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderWithProviders } from '@/shared/lib/test';

import { HeaderAutoHide } from './header-auto-hide';
import { SiteHeader } from './site-header';

/** jsdom에는 <dialog>의 showModal·close가 없어 열림 상태만 흉내 냅니다. */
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
  beforeEach(() => {
    stubDialog();
    window.matchMedia = (query) => ({ matches: false, media: query }) as MediaQueryList;
  });

  it('가운데 로고가 첫 화면 링크이고, 찜·계정·장바구니는 이름으로 찾을 수 있다', () => {
    renderWithProviders(<SiteHeader />);
    const header = screen.getByRole('banner');
    expect(within(header).getByRole('link', { name: /Sword & Blade/ })).toHaveAttribute('href', '/');
    expect(within(header).getByRole('link', { name: /찜 목록/ })).toHaveAttribute('href', '/wishlist');
    expect(within(header).getByRole('link', { name: '로그인' })).toHaveAttribute('href', '/login');
    expect(within(header).getByRole('link', { name: /장바구니/ })).toHaveAttribute('href', '/cart');
  });

  it('메뉴 버튼으로 서랍을 열고, 닫으면 버튼으로 초점이 돌아온다', async () => {
    const user = userEvent.setup();
    renderWithProviders(<SiteHeader />);
    const open = screen.getByRole('button', { name: '메뉴 열기' });
    expect(open).toHaveAttribute('aria-expanded', 'false');
    await user.click(open);
    expect(open).toHaveAttribute('aria-expanded', 'true');
    const drawer = screen.getByRole('dialog', { name: '쇼핑몰 메뉴' });
    expect(within(drawer).getByRole('link', { name: '동양 도검' })).toHaveAttribute('href', '/?category=east');
    expect(within(drawer).getByRole('link', { name: '도검 비교' })).toHaveAttribute('href', '/compare');
    await user.click(within(drawer).getByRole('button', { name: '메뉴 닫기' }));
    expect(open).toHaveAttribute('aria-expanded', 'false');
    expect(open).toHaveFocus();
  });
});

describe('HeaderAutoHide', () => {
  const scrollTo = (y: number) => {
    Object.defineProperty(window, 'scrollY', { value: y, configurable: true });
    act(() => {
      fireEvent.scroll(window);
    });
  };

  beforeEach(() => {
    window.matchMedia = (query) => ({ matches: false, media: query }) as MediaQueryList;
    Object.defineProperty(window, 'scrollY', { value: 0, configurable: true });
  });

  it('아래로 스크롤하면 머리글을 숨기고, 위로 올리면 다시 보인다', () => {
    const { container } = renderWithProviders(
      <>
        <header id="h" />
        <HeaderAutoHide targetId="h" />
      </>,
    );
    const header = container.querySelector('#h')!;
    scrollTo(400);
    expect(header).toHaveAttribute('data-hidden');
    scrollTo(300);
    expect(header).not.toHaveAttribute('data-hidden');
  });

  it('동작 줄이기를 켜면 숨기지 않는다', () => {
    window.matchMedia = (query) => ({ matches: true, media: query }) as MediaQueryList;
    const { container } = renderWithProviders(
      <>
        <header id="h" />
        <HeaderAutoHide targetId="h" />
      </>,
    );
    scrollTo(400);
    expect(container.querySelector('#h')).not.toHaveAttribute('data-hidden');
  });
});
