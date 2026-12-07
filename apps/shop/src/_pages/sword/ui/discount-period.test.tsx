// 그려진 화면에서 요소를 찾는 도구입니다.
import { screen } from '@testing-library/react';

// 번역 제공자로 감싸 그리는 도우미입니다.
import { renderWithProviders } from '@/shared/lib/test';

// 테스트 대상입니다.
import { DiscountPeriod } from './discount-period';

// 시계를 고정하지 않아도 되도록 아주 먼 날짜로 기간을 정합니다.
describe('DiscountPeriod', () => {
  it('할인 중이면 끝나는 날을 알린다', () => {
    renderWithProviders(<DiscountPeriod sword={{ discount: { rate: 10, endsAt: '2999-12-31' } }} />);
    // 한국어 긴 날짜 형식으로 끝나는 날이 보입니다.
    expect(screen.getByText('2999년 12월 31일까지 할인')).toBeInTheDocument();
  });

  it('시작 전이면 시작하는 날과 할인율을 알린다', () => {
    // 영어 화면에서는 영어 날짜 형식으로 보입니다.
    renderWithProviders(<DiscountPeriod sword={{ discount: { rate: 15, startsAt: '2999-01-01' } }} />, {
      locale: 'en',
    });
    expect(screen.getByText('15% off from January 1, 2999')).toBeInTheDocument();
  });

  it('기한이 없거나 할인이 없으면 그리지 않는다', () => {
    // 기한 없는 할인과 할인 없는 도검을 함께 그립니다.
    const { container } = renderWithProviders(
      <>
        <DiscountPeriod sword={{ discount: { rate: 10 } }} />
        <DiscountPeriod sword={{}} />
      </>,
    );
    // 둘 다 아무것도 그리지 않아야 합니다.
    expect(container).toBeEmptyDOMElement();
  });
});
