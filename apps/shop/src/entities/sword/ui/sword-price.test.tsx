// 번역 제공자로 감싸 그리는 도우미입니다.
import { renderWithProviders } from '@/shared/lib/test';

// 테스트 대상입니다.
import { SwordPrice } from './sword-price';

// 시계를 고정하지 않아도 되도록 할인 기간은 아주 먼 날짜로 정합니다.
const price = 2_900_000;

describe('SwordPrice', () => {
  it('할인 기간이면 할인가와 할인율을 보여 준다', () => {
    // 기간이 없는 할인은 늘 적용됩니다.
    const { container } = renderWithProviders(<SwordPrice sword={{ price, discount: { rate: 10 } }} />);
    expect(container.textContent).toBe('정가 2,900,000원 할인가 2,610,000원 10% 할인');
  });

  it('시작 전이거나 끝난 할인은 정가만 보여 준다', () => {
    // 2999년에 시작하는 할인은 아직 시작 전입니다.
    const scheduled = renderWithProviders(
      <SwordPrice sword={{ price, discount: { rate: 10, startsAt: '2999-01-01' } }} />,
    );
    expect(scheduled.container.textContent).toBe('2,900,000원');
    // 다음 렌더와 섞이지 않게 화면에서 뗍니다.
    scheduled.unmount();
    // 2000년에 끝난 할인입니다.
    const ended = renderWithProviders(<SwordPrice sword={{ price, discount: { rate: 10, endsAt: '2000-01-31' } }} />);
    expect(ended.container.textContent).toBe('2,900,000원');
  });
});
