// 컴포넌트를 가짜 화면에 그리고 찾는 도구입니다.
import { render, screen } from '@testing-library/react';

import { OrderHistory } from './order-history';

import type { Order } from '@snb/domain';

// 테스트에 필요한 값만 채운 주문입니다.
const order = (history?: Order['history']): Order => ({
  id: 'SNB-20261207-0001',
  createdAt: '2026-12-07T01:00:00.000Z',
  status: 'preparing',
  destination: 'KR',
  customer: { name: '김가상', email: 'a@example.com', phone: '010-0000-0000', postalCode: '03000', address: '서울' },
  lines: [],
  paymentMethod: 'card',
  permitConfirmed: false,
  amounts: { goods: 0, shipping: 0, duty: 0, vat: 0, total: 0 },
  ...(history ? { history } : {}),
});

describe('OrderHistory', () => {
  it('누가 언제 어떤 상태로 바꿨는지 오래된 것부터 목록으로 보여 준다', () => {
    render(
      <OrderHistory
        order={order([
          { status: 'paid', at: '2026-12-07T01:00:00.000Z', by: 'customer' },
          { status: 'preparing', at: '2026-12-07T02:30:00.000Z', by: 'admin' },
        ])}
      />,
    );
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0]?.textContent).toMatch(/결제 완료 · 고객/);
    expect(items[1]?.textContent).toMatch(/출고 준비 · 어드민/);
  });

  it('이력을 남기기 전에 만든 주문은 그 사실을 알린다', () => {
    render(<OrderHistory order={order()} />);
    expect(screen.getByText(/이력을 남기기 전에 만든 주문입니다/)).toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });
});
