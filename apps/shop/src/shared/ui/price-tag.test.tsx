// 그려진 화면에서 요소를 찾는 도구입니다.
import { screen } from '@testing-library/react';

// 번역 제공자로 감싸 그려 주는 테스트 도우미입니다.
import { renderWithProviders } from '@/shared/lib/test';

// 테스트 대상입니다.
import { PriceTag } from './price-tag';

describe('PriceTag', () => {
  it('할인이 없으면 금액만 보여 준다', () => {
    // 정가와 판매가가 같으면 할인이 아닙니다.
    const { container } = renderWithProviders(<PriceTag price={68_000} listPrice={68_000} rate={0} />);
    expect(container.textContent).toBe('68,000원');
    // 줄 그은 정가(<del>)가 없어야 합니다.
    expect(container.querySelector('del')).toBeNull();
  });

  it('할인 중이면 정가에 줄을 긋고, 정가·할인가·할인율을 글자로도 알린다', () => {
    const { container } = renderWithProviders(<PriceTag price={57_800} listPrice={68_000} rate={15} />);
    // 줄 그은 정가에 숨긴 글자 '정가'가 붙어 있어야 합니다.
    expect(container.querySelector('del')).toHaveTextContent('정가 68,000원');
    // 화면 낭독기가 읽는 전체 글자입니다. 낱말 사이가 띄어져 있는지까지 확인합니다.
    expect(container.textContent).toBe('정가 68,000원 할인가 57,800원 15% 할인');
    // 할인율은 눈에도 보여야 합니다(색만으로 알리지 않음).
    expect(screen.getByText('15% 할인')).toBeVisible();
  });

  it('할인율 없이 정가만 주면 할인율 글자는 뺀다(주문 영수증)', () => {
    // rate를 주지 않은 경우입니다.
    const { container } = renderWithProviders(<PriceTag price={115_600} listPrice={136_000} />);
    expect(container.textContent).toBe('정가 136,000원 할인가 115,600원');
  });

  it('영어 화면에서는 ₩와 영어 이름을 쓴다', () => {
    // 두 번째 인자로 영어 화면을 고릅니다.
    const { container } = renderWithProviders(<PriceTag price={57_800} listPrice={68_000} rate={15} />, {
      locale: 'en',
    });
    expect(container.textContent).toBe('Regular price ₩68,000 Sale price ₩57,800 15% off');
  });
});
