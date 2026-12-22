// 그려진 화면에서 요소를 찾는 도구입니다.
import { screen } from '@testing-library/react';

// 실제 시드 도검으로 확인합니다.
import { SEED_SWORDS } from '@snb/mocks';

// 번역 제공자로 감싸 그리는 도우미입니다.
import { renderWithProviders } from '@/shared/lib/test';

// 테스트 대상입니다.
import { SwordTile } from './sword-tile';

// 첫 번째 시드 도검(쌍수도)입니다. 상품 사진으로 보여 주는 도검입니다.
const sword = SEED_SWORDS[0]!;
// 부조로 보여 주는 도검(상품 사진이 없는 두 번째 시드 도검)입니다.
const reliefSword = SEED_SWORDS[1]!;

describe('SwordTile', () => {
  it('이름과 가격이 링크 이름이 되고 상세로 이동한다', () => {
    renderWithProviders(<SwordTile sword={sword} />);
    // 역할(link)과 이름으로 찾습니다. 사용자가 화면 낭독기로 듣는 이름과 같습니다. 정규식 .*는 "사이에 무엇이 있어도 됨"입니다.
    const link = screen.getByRole('link', { name: /쌍수도.*17,600,000원/ });
    // 링크가 상세 주소를 가리키는지 봅니다.
    expect(link).toHaveAttribute('href', '/swords/ssangsudo');
  });

  it('부조 그림은 장식으로 숨긴다', () => {
    const { container } = renderWithProviders(<SwordTile sword={reliefSword} />);
    // 부조 SVG는 장식이라 화면 낭독기에서 숨겨져 있어야 합니다.
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('상품 사진이 있는 도검은 부조 대신 사진을 장식으로 보여 준다', () => {
    const { container } = renderWithProviders(<SwordTile sword={sword} />);
    // 대표 사진(세로로 긴 칸에 가장 가까운 세 번째 사진)을 쓰고 부조는 그리지 않습니다.
    expect(container.querySelector('img')).toHaveAttribute('src', '/photos/swords/ssangsudo/3.webp');
    expect(container.querySelector('svg')).toBeNull();
    // 대체 텍스트가 빈 그림은 화면 낭독기가 읽지 않으므로, 이미지 역할로는 찾아지지 않습니다.
    expect(screen.queryByRole('img')).toBeNull();
  });

  it('화면 전환의 출발점으로 쓰지 않아도(heroSource 끔) 부조와 링크는 그대로다', () => {
    // 전환 이름은 브라우저가 전환할 때만 붙으므로(E2E가 확인), 여기서는 그림과 링크가 그대로인지만 봅니다.
    const { container } = renderWithProviders(<SwordTile sword={reliefSword} heroSource={false} />);
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByRole('link', { name: new RegExp(reliefSword.name) })).toHaveAttribute(
      'href',
      `/swords/${reliefSword.slug}`,
    );
  });

  it('할인 중이면 정가·할인가·할인율이 링크 이름에 들어간다', () => {
    // 10% 할인을 붙인 도검입니다.
    renderWithProviders(<SwordTile sword={{ ...sword, discount: { rate: 10 } }} />);
    expect(
      screen.getByRole('link', { name: /쌍수도.*정가 17,600,000원.*할인가 15,840,000원.*10% 할인/ }),
    ).toBeInTheDocument();
  });

  it('폴더 사진이 없어도 어드민에서 올린 사진이 있으면 그 첫 장을 보여 준다', () => {
    const { container } = renderWithProviders(
      <SwordTile sword={{ ...reliefSword, images: [{ url: '/api/images/a', alt: '칼날' }] }} />,
    );
    expect(container.querySelector('img')).toHaveAttribute('src', '/api/images/a');
    expect(container.querySelector('svg')).toBeNull();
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
