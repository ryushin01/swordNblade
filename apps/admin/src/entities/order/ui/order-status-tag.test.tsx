// 주문 상태 표시 테스트입니다.
import { render, screen } from '@testing-library/react';

import { OrderStatusTag } from './order-status-tag';

describe('OrderStatusTag', () => {
  // 색 점만이 아니라 상태 이름이 글자로 보이는지 확인합니다(색만으로 정보를 전하지 않음).
  it('상태를 색이 아니라 글자로도 보여 준다', () => {
    render(<OrderStatusTag status="permit-review" />);
    expect(screen.getByText('허가 확인 중')).toBeInTheDocument();
  });
});
