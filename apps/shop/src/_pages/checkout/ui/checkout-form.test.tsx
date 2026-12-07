// 화면에서 찾기, 기다리기, 특정 요소 안에서 찾기입니다.
import { screen, waitFor, within } from '@testing-library/react';
// 실제 사용자처럼 입력·클릭합니다.
import userEvent from '@testing-library/user-event';

// 화면에 보일 금액을 서버와 같은 방식으로 계산하려고 가져옵니다.
import { DEFAULT_CUSTOMS_CONFIG, estimateCustoms, formatKRW, priceOf } from '@snb/domain';
// 실제 시드 도검입니다.
import { SEED_SWORDS } from '@snb/mocks';
// Node용 Mock 서버입니다. 주문 요청을 실제처럼 처리합니다.
import { createMockServer } from '@snb/mocks/node';

// 제공자로 감싸 그리는 도우미입니다.
import { renderWithProviders } from '@/shared/lib/test';

// 테스트 대상입니다.
import { CheckoutForm } from './checkout-form';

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

/**
 * 주문 요약에 보일 결제 금액(쌍수도 1점, 국내 배송)입니다. 서버도 같은 값으로 계산합니다.
 */
const quotedTotal = () => {
  const sword = SEED_SWORDS[0]!;
  return estimateCustoms(
    [{ origin: sword.origin, unitPrice: priceOf(sword, Date.now()).price, quantity: 1 }],
    'KR',
    DEFAULT_CUSTOMS_CONFIG,
  ).totals.total;
};

// 주문서를 그리고, 사용자 조작 도구와 onPlaced 가짜 함수를 돌려줍니다. 인자의 기본값으로 필요한 것만 바꿔 쓸 수 있습니다.
const setup = ({ onPlaced = vi.fn(), expectedTotal = quotedTotal() } = {}) => {
  renderWithProviders(
    <CheckoutForm
      destination="KR"
      lines={[{ swordId: 'sw-001', quantity: 1 }]}
      needsPermit
      permitNote="허가 안내 문구"
      expectedTotal={expectedTotal}
      swordNames={{ 'sw-001': '쌍수도' }}
      onPlaced={onPlaced}
    />,
  );
  return { onPlaced, user: userEvent.setup() };
};

// 모든 칸을 올바르게 채웁니다. 칸은 레이블 글자로 찾습니다(사용자가 보는 그대로).
const fillValid = async (user: ReturnType<typeof userEvent.setup>) => {
  // '받는 분'은 묶음 제목(legend)에도 있어, input만 고르도록 selector를 줍니다.
  await user.type(screen.getByLabelText(/받는 분/, { selector: 'input' }), '홍길동');
  await user.type(screen.getByLabelText(/이메일/), 'test@example.com');
  await user.type(screen.getByLabelText(/연락처/), '010-1234-5678');
  await user.type(screen.getByLabelText(/우편번호/), '04524');
  await user.type(screen.getByLabelText(/^주소/), '서울 중구 세종대로 110');
  // 결제 수단과 확인란은 역할로 찾습니다.
  await user.click(screen.getByRole('radio', { name: /신용카드/ }));
  await user.click(screen.getByRole('checkbox'));
};

describe('CheckoutForm', () => {
  it('빈 채로 제출하면 오류 요약으로 초점을 옮기고 칸마다 안내한다', async () => {
    const { user } = setup();
    // 아무것도 적지 않고 제출합니다.
    await user.click(screen.getByRole('button', { name: '결제하기' }));

    // 오류 요약(role="alert")이 나타나고 초점이 그리로 갑니다.
    const alert = await screen.findByRole('alert');
    await waitFor(() => expect(alert).toHaveFocus());
    // 요약 안의 링크가 틀린 칸(#checkout-name)을 가리킵니다.
    expect(screen.getByRole('link', { name: /받는 분: 받는 분 이름을 입력해 주세요/ })).toHaveAttribute(
      'href',
      '#checkout-name',
    );
    // 틀린 칸에는 aria-invalid가 붙습니다.
    expect(screen.getByLabelText(/받는 분/, { selector: 'input' })).toHaveAttribute('aria-invalid', 'true');
    // 확인란은 허가 안내문을 설명으로 갖습니다.
    expect(screen.getByRole('checkbox')).toHaveAccessibleDescription(/허가 안내 문구/);
  });

  it('올바르게 채우면 주문을 한 번만 보낸다', async () => {
    const { user, onPlaced } = setup();
    await fillValid(user);

    const submit = screen.getByRole('button', { name: '결제하기' });
    // 결제 버튼을 빠르게 두 번 누릅니다.
    await user.dblClick(submit);

    // 주문은 한 번만 만들어져야 합니다. Mock 데이터에도 한 건만 있어야 합니다.
    await waitFor(() => expect(onPlaced).toHaveBeenCalledTimes(1));
    expect(db.read().orders.filter((order) => order.customer.name === '홍길동')).toHaveLength(1);
  });

  it('주문하는 사이 재고가 줄었으면 어느 도검이 몇 점 남았는지 알리고 장바구니 링크를 준다', async () => {
    // 주문 직전에 재고가 0이 된 상황을 만듭니다.
    db.write((state) => ({
      ...state,
      swords: state.swords.map((sword) => (sword.id === 'sw-001' ? { ...sword, stock: 0 } : sword)),
    }));
    const { user, onPlaced } = setup();
    await fillValid(user);
    await user.click(screen.getByRole('button', { name: '결제하기' }));

    const alert = await screen.findByRole('alert');
    // 어느 도검이 품절인지 알리고, 장바구니로 가는 링크를 줍니다.
    expect(alert).toHaveTextContent('쌍수도은(는) 품절되었습니다. 장바구니에서 삭제한 뒤 다시 주문해 주세요.');
    expect(within(alert).getByRole('link', { name: '장바구니로 가기' })).toHaveAttribute('href', '/cart');
    await waitFor(() => expect(alert).toHaveFocus());
    // 주문은 만들어지지 않습니다.
    expect(onPlaced).not.toHaveBeenCalled();
  });

  it('주문하는 사이 결제 금액이 바뀌었으면 주문하지 않고 바뀐 금액을 알린다', async () => {
    // 화면에 보인 금액을 일부러 틀리게(1,000원) 줍니다.
    const { user, onPlaced } = setup({ expectedTotal: 1_000 });
    await fillValid(user);
    await user.click(screen.getByRole('button', { name: '결제하기' }));

    const alert = await screen.findByRole('alert');
    // 서버가 계산한 실제 금액을 알려 줍니다.
    expect(alert).toHaveTextContent(`결제 금액이 ${formatKRW(quotedTotal())}으로 바뀌었습니다`);
    await waitFor(() => expect(alert).toHaveFocus());
    expect(onPlaced).not.toHaveBeenCalled();
    // 주문은 만들어지지 않고 Mock 데이터에도 없습니다.
    expect(db.read().orders.filter((order) => order.customer.name === '홍길동')).toHaveLength(0);
  });
});
