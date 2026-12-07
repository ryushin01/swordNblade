// within: 특정 요소 "안에서만" 찾을 때 씁니다.
import { screen, within } from '@testing-library/react';

// 기본 관세 설정과 계산 함수입니다.
import { DEFAULT_CUSTOMS_CONFIG, estimateCustoms } from '@snb/domain';

// 번역 제공자로 감싸 그리는 도우미입니다.
import { renderWithProviders } from '@/shared/lib/test';

// 테스트 대상입니다.
import { CustomsBreakdown } from './customs-breakdown';

describe('CustomsBreakdown', () => {
  it('출고지별 경로와 결제 예정 금액을 보여 준다', () => {
    // 일본 출고 한 점과 국내 출고 한 점을 한국으로 보내는 경우입니다.
    const estimate = estimateCustoms(
      [
        { origin: 'JP', unitPrice: 4_500_000, quantity: 1 },
        { origin: 'KR', unitPrice: 6_800_000, quantity: 1 },
      ],
      'KR',
      DEFAULT_CUSTOMS_CONFIG,
    );
    renderWithProviders(<CustomsBreakdown estimate={estimate} config={DEFAULT_CUSTOMS_CONFIG} />);

    // 출고지별 칸(목록 항목)을 모두 찾습니다.
    const shipments = screen.getAllByRole('listitem');
    // 첫 칸은 일본 → 대한민국 경로입니다.
    expect(within(shipments[0]!).getByText('일본 → 대한민국')).toBeInTheDocument();
    // 둘째 칸은 국내 배송이라 관세가 없습니다.
    expect(within(shipments[1]!).getByText('국내 배송 · 관세 없음')).toBeInTheDocument();
    // '결제 예정 금액' 옆 칸의 값이 계산한 총액과 같은지 봅니다.
    expect(screen.getByText('결제 예정 금액').nextSibling).toHaveTextContent(
      `${estimate.totals.total.toLocaleString('ko-KR')}원`,
    );
  });

  it('해외 배송이면 현지 통화 환산액을 함께 보여 준다', () => {
    // 한국에서 미국으로 보내는 경우입니다.
    const estimate = estimateCustoms(
      [{ origin: 'KR', unitPrice: 1_390_000, quantity: 1 }],
      'US',
      DEFAULT_CUSTOMS_CONFIG,
    );
    renderWithProviders(<CustomsBreakdown estimate={estimate} config={DEFAULT_CUSTOMS_CONFIG} />);
    // 달러 환산액 문구가 보여야 합니다.
    expect(screen.getByText(/약 US\$/)).toBeInTheDocument();
  });
});

describe('CustomsBreakdown (영어)', () => {
  it('국가 이름과 항목을 영어로 보여 준다', () => {
    const estimate = estimateCustoms(
      [{ origin: 'JP', unitPrice: 4_500_000, quantity: 1 }],
      'KR',
      DEFAULT_CUSTOMS_CONFIG,
    );
    // 영어 화면으로 그립니다.
    renderWithProviders(<CustomsBreakdown estimate={estimate} config={DEFAULT_CUSTOMS_CONFIG} />, { locale: 'en' });
    expect(screen.getByText('Japan → South Korea')).toBeInTheDocument();
    expect(screen.getByText('Estimated total').nextSibling).toHaveTextContent('₩5,446,980');
  });
});
