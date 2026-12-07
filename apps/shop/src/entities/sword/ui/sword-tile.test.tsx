// 그려진 화면에서 요소를 찾는 도구입니다.
import { screen } from '@testing-library/react';

// 실제 시드 도검으로 확인합니다.
import { SEED_SWORDS } from '@snb/mocks';

// 번역 제공자로 감싸 그리는 도우미입니다.
import { renderWithProviders } from '@/shared/lib/test';

// 테스트 대상입니다.
import { SwordTile } from './sword-tile';

// 첫 번째 시드 도검(쌍수도)입니다.
const sword = SEED_SWORDS[0]!;

describe('SwordTile', () => {
  it('이름과 가격이 링크 이름이 되고 상세로 이동한다', () => {
    renderWithProviders(<SwordTile sword={sword} />);
    // 역할(link)과 이름으로 찾습니다. 사용자가 화면 낭독기로 듣는 이름과 같습니다. 정규식 .*는 "사이에 무엇이 있어도 됨"입니다.
    const link = screen.getByRole('link', { name: /쌍수도.*17,600,000원/ });
    // 링크가 상세 주소를 가리키는지 봅니다.
    expect(link).toHaveAttribute('href', '/swords/ssangsudo');
  });

  it('부조 그림은 장식으로 숨긴다', () => {
    const { container } = renderWithProviders(<SwordTile sword={sword} />);
    // 부조 SVG는 장식이라 화면 낭독기에서 숨겨져 있어야 합니다.
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('부조에 상세의 큰 부조로 날아가는 화면 전환 키를 단다', () => {
    const { container } = renderWithProviders(<SwordTile sword={sword} />);
    // 화면 전환 출발점 표시(data-hero-exit-key)가 붙었는지 봅니다.
    expect(container.querySelector('svg')).toHaveAttribute('data-hero-exit-key', 'ssangsudo');
  });

  it('heroSource를 끄면 화면 전환 키를 달지 않는다(같은 도검이 두 번 나오는 목록)', () => {
    // 끄면 표시가 없어야 합니다.
    const { container } = renderWithProviders(<SwordTile sword={sword} heroSource={false} />);
    expect(container.querySelector('svg')).not.toHaveAttribute('data-hero-exit-key');
  });

  it('할인 중이면 정가·할인가·할인율이 링크 이름에 들어간다', () => {
    // 10% 할인을 붙인 도검입니다.
    renderWithProviders(<SwordTile sword={{ ...sword, discount: { rate: 10 } }} />);
    expect(
      screen.getByRole('link', { name: /쌍수도.*정가 17,600,000원.*할인가 15,840,000원.*10% 할인/ }),
    ).toBeInTheDocument();
  });

  it('재고가 없으면 품절로 보인다', () => {
    // 재고 0인 도검입니다.
    renderWithProviders(<SwordTile sword={{ ...sword, stock: 0 }} />);
    expect(screen.getByRole('link', { name: /품절/ })).toBeInTheDocument();
  });
});

describe('SwordTile (영어)', () => {
  it('영어 화면에서는 원화를 ₩로 쓰고 원어 이름을 부제로 보여 준다', () => {
    // 영어 화면에는 영어로 바꾼 도검을 넘깁니다. 주소에도 /en이 붙습니다.
    renderWithProviders(<SwordTile sword={{ ...sword, name: sword.nameEn }} />, { locale: 'en' });
    expect(screen.getByRole('link', { name: /Ssangsudo.*雙手刀.*₩17,600,000/ })).toHaveAttribute(
      'href',
      '/en/swords/ssangsudo',
    );
  });
});
