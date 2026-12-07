// 화면에서 찾기와, 조건이 맞을 때까지 기다리기입니다.
import { screen, waitFor } from '@testing-library/react';
// 실제 사용자처럼 클릭합니다.
import userEvent from '@testing-library/user-event';

// Node용 Mock 서버입니다.
import { createMockServer } from '@snb/mocks/node';

// 로그인 토큰을 넣으려고 저장소를 가져옵니다.
import { useSessionStore } from '@/entities/session';
// 제공자로 감싸 그리는 도우미입니다.
import { renderWithProviders } from '@/shared/lib/test';

// 테스트 대상입니다.
import { CancelOrder } from './cancel-order';

// Mock 서버와 그 데이터입니다.
const { server, db } = createMockServer();

// 서버를 켜고, 테스트마다 되돌리고, 끝나면 끕니다.
beforeAll(() => {
  server.listen({ onUnhandledFrame: 'error' });
});
afterEach(() => {
  server.resetHandlers();
  db.reset();
});
afterAll(() => {
  server.close();
});

// 회원을 만들고, 첫 주문을 그 회원의 '결제 완료' 주문으로 바꿔 둡니다.
const setupMemberOrder = async () => {
  // Mock API로 가입합니다.
  const response = await fetch('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ name: '가상', email: 'cancel@example.com', password: 'sword1234' }),
  });
  const { token, user } = (await response.json()) as { token: string; user: { id: string } };
  // 받은 토큰으로 로그인 상태를 만듭니다.
  useSessionStore.getState().setToken(token);
  // Mock 데이터의 첫 주문을 이 회원의 것으로 바꿉니다.
  db.write((state) => ({
    ...state,
    orders: state.orders.map((order, index) => (index === 0 ? { ...order, status: 'paid', userId: user.id } : order)),
  }));
  // 바뀐 첫 주문을 돌려줍니다.
  return db.read().orders[0]!;
};

describe('CancelOrder', () => {
  // 테스트마다 로그아웃 상태로 되돌립니다.
  afterEach(() => useSessionStore.getState().setToken(null));

  it('확인 버튼으로 초점을 옮기고, 그만두면 처음 버튼으로 돌아온다', async () => {
    renderWithProviders(<CancelOrder orderId="x" />);
    const user = userEvent.setup();
    // 취소 버튼을 누르면 확인 버튼으로 초점이 갑니다.
    await user.click(screen.getByRole('button', { name: '주문 취소' }));
    expect(screen.getByRole('button', { name: '취소 확정' })).toHaveFocus();
    // 그만두면 처음 버튼으로 초점이 돌아옵니다.
    await user.click(screen.getByRole('button', { name: '그대로 두기' }));
    expect(screen.getByRole('button', { name: '주문 취소' })).toHaveFocus();
  });

  it('두 번 눌러도 한 번만 취소해 재고를 한 번만 돌려준다', async () => {
    const order = await setupMemberOrder();
    // 취소 전의 재고를 기억합니다.
    const line = order.lines[0]!;
    const before = db.read().swords.find((sword) => sword.id === line.swordId)!.stock;
    renderWithProviders(<CancelOrder orderId={order.id} />);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: '주문 취소' }));
    // 확인 버튼을 빠르게 두 번 누릅니다(dblClick).
    await user.dblClick(screen.getByRole('button', { name: '취소 확정' }));
    // 주문이 취소 상태가 될 때까지 기다립니다.
    await waitFor(() => expect(db.read().orders[0]!.status).toBe('cancelled'));
    // 재고는 주문 수량만큼 "한 번만" 돌아와야 합니다.
    expect(db.read().swords.find((sword) => sword.id === line.swordId)!.stock).toBe(before + line.quantity);
    // 두 번째 요청이 나가 실패 안내가 뜨는 일이 없어야 합니다.
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
