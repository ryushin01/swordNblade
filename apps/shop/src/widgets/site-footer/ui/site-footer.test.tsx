// 그려진 화면에서 요소를 찾는 도구입니다.
import { screen } from '@testing-library/react';

// 번역 제공자로 감싸 그리는 도우미입니다.
import { renderWithProviders } from '@/shared/lib/test';

// 테스트 대상입니다.
import { SiteFooter } from './site-footer';

describe('SiteFooter', () => {
  it('3D 모델의 CC-BY-4.0 출처(저작자·라이선스·원본)를 링크와 함께 적는다', () => {
    renderWithProviders(<SiteFooter />);
    // <footer>는 'contentinfo' 역할로 찾습니다.
    const footer = screen.getByRole('contentinfo');
    // 작품 이름·저작자·라이선스가 글자로 적혀 있는지 봅니다(CC-BY-4.0의 의무).
    expect(footer).toHaveTextContent('This work is based on "Excalibur - Fate/Grand Order"');
    expect(footer).toHaveTextContent('by Beto Alarcon');
    expect(footer).toHaveTextContent('licensed under CC-BY-4.0');
    // 저작자와 라이선스로 가는 링크도 있어야 합니다.
    expect(screen.getByRole('link', { name: 'https://sketchfab.com/betabel' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'http://creativecommons.org/licenses/by/4.0/' })).toBeInTheDocument();
  });

  it('주문 조회·관리자 링크와 모든 화면에서 쓸 수 있는 언어 링크를 둔다', () => {
    renderWithProviders(<SiteFooter />);
    // 링크는 이름으로 찾고, 가리키는 주소를 확인합니다.
    expect(screen.getByRole('link', { name: '비회원 주문 조회' })).toHaveAttribute('href', '/orders/lookup');
    expect(screen.getByRole('link', { name: '관리자 화면 보기' })).toHaveAttribute('href', '/admin');
    expect(screen.getByRole('link', { name: 'English' })).toHaveAttribute('href', '/en');
  });
});
