import { screen } from '@testing-library/react';

import { renderWithProviders } from '@/shared/lib/test';

import { SiteFooter } from './site-footer';

describe('SiteFooter', () => {
  it('3D 모델의 CC-BY-4.0 출처(저작자·라이선스·원본)를 링크와 함께 적는다', () => {
    renderWithProviders(<SiteFooter />);
    const footer = screen.getByRole('contentinfo');
    expect(footer).toHaveTextContent('This work is based on "Excalibur - Fate/Grand Order"');
    expect(footer).toHaveTextContent('by Beto Alarcon');
    expect(footer).toHaveTextContent('licensed under CC-BY-4.0');
    expect(screen.getByRole('link', { name: 'https://sketchfab.com/betabel' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'http://creativecommons.org/licenses/by/4.0/' })).toBeInTheDocument();
  });

  it('주문 조회·관리자 링크와 모든 화면에서 쓸 수 있는 언어 링크를 둔다', () => {
    renderWithProviders(<SiteFooter />);
    expect(screen.getByRole('link', { name: '비회원 주문 조회' })).toHaveAttribute('href', '/orders/lookup');
    expect(screen.getByRole('link', { name: '관리자 화면 보기' })).toHaveAttribute('href', '/admin');
    expect(screen.getByRole('link', { name: 'English' })).toHaveAttribute('href', '/en');
  });
});
