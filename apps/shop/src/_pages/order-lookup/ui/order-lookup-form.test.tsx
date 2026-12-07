// 화면에서 찾기와 기다리기입니다.
import { screen, waitFor } from '@testing-library/react';
// 실제 사용자처럼 입력·클릭합니다.
import userEvent from '@testing-library/user-event';

// Node용 Mock 서버입니다.
import { createMockServer } from '@snb/mocks/node';

// 제공자로 감싸 그리는 도우미입니다.
import { renderWithProviders } from '@/shared/lib/test';

// 테스트 대상입니다.
import { OrderLookupForm } from './order-lookup-form';

// 주문 타입입니다.
import type { Order } from '@snb/domain';

// 화면 이동(push)이 불렸는지 볼 가짜 함수입니다. vi.mock보다 먼저 준비되게 끌어올립니다.
const push = vi.hoisted(() => vi.fn());
// i18n 모듈에서 useRouter만 가짜로 바꾸고 나머지(Link 등)는 원래 것을 씁니다. importOriginal이 원래 모듈을 줍니다.
vi.mock('@/shared/i18n', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/shared/i18n')>()),
  useRouter: () => ({ push, replace: vi.fn(), prefetch: vi.fn(), back: vi.fn(), refresh: vi.fn() }),
}));

const { server, db } = createMockServer();

// 서버를 켜고, 테스트마다 데이터·저장소·이동 기록을 되돌리고, 끝나면 끕니다.
beforeAll(() => {
  server.listen({ onUnhandledFrame: 'error' });
});
afterEach(() => {
  server.resetHandlers();
  db.reset();
  localStorage.clear();
  // 주문번호가 테스트마다 같아지므로(db.reset) 앞 테스트의 이동 기록을 지웁니다.
  push.mockClear();
});
afterAll(() => {
  server.close();
});

// Mock API로 비회원 주문을 하나 만들어 돌려줍니다.
async function placeGuestOrder(): Promise<Order> {
  const response = await fetch('/api/orders', {
    method: 'POST',
    body: JSON.stringify({
      destination: 'KR',
      customer: {
        name: '김가상',
        email: 'guest@example.com',
        phone: '010-1234-5678',
        postalCode: '04524',
        address: '서울 중구 세종대로 110',
      },
      lines: [{ swordId: 'sw-004', quantity: 1 }],
      paymentMethod: 'card',
      permitConfirmed: true,
    }),
  });
  return (await response.json()) as Order;
}

describe('OrderLookupForm', () => {
  it('비운 칸을 오류 요약에 모으고 초점을 옮긴다', async () => {
    const user = userEvent.setup();
    renderWithProviders(<OrderLookupForm />);
    // 아무것도 적지 않고 제출합니다.
    await user.click(screen.getByRole('button', { name: '주문 찾기' }));
    // 오류 요약이 뜨고 초점이 갑니다.
    const alert = await screen.findByRole('alert');
    await waitFor(() => expect(alert).toHaveFocus());
    // 요약의 링크가 주문번호 칸을 가리키고, 이메일 칸은 잘못된 입력으로 표시됩니다.
    expect(screen.getByRole('link', { name: '주문번호: 주문번호를 입력해 주세요.' })).toHaveAttribute(
      'href',
      '#lookup-id',
    );
    expect(screen.getByRole('textbox', { name: /^이메일/ })).toHaveAttribute('aria-invalid', 'true');
  });

  it('고쳐서 다시 보내면 앞서 보인 오류를 지운다', async () => {
    const user = userEvent.setup();
    const order = await placeGuestOrder();
    renderWithProviders(<OrderLookupForm />);
    // 먼저 빈 채로 제출해 오류를 띄웁니다.
    await user.click(screen.getByRole('button', { name: '주문 찾기' }));
    expect(await screen.findByRole('alert')).toBeInTheDocument();

    // 올바른 값으로 고쳐 다시 제출합니다.
    await user.type(screen.getByRole('textbox', { name: /^주문번호/ }), order.id);
    await user.type(screen.getByRole('textbox', { name: /^이메일/ }), 'guest@example.com');
    await user.click(screen.getByRole('button', { name: '주문 찾기' }));
    // 응답을 기다리는 동안에도 앞의 오류는 사라져 있어야 합니다.
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /^주문번호/ })).not.toHaveAttribute('aria-invalid');
    expect(screen.getByRole('textbox', { name: /^이메일/ })).not.toHaveAttribute('aria-invalid');
    // 찾으면 주문 확인 화면으로 이동합니다.
    await waitFor(() => expect(push).toHaveBeenCalledWith(`/orders/${order.id}`));
  });

  it('틀리면 어느 칸인지 밝히지 않고, 맞으면 주문 키를 남기고 주문 확인으로 간다', async () => {
    const user = userEvent.setup();
    const order = await placeGuestOrder();
    renderWithProviders(<OrderLookupForm />);
    await user.type(screen.getByRole('textbox', { name: /^주문번호/ }), order.id);
    // 주문번호는 맞지만 이메일이 다른 경우입니다.
    await user.type(screen.getByRole('textbox', { name: /^이메일/ }), 'other@example.com');
    await user.click(screen.getByRole('button', { name: '주문 찾기' }));
    // 어느 칸이 틀렸는지 밝히지 않는 문구가 뜨고, 칸에도 오류 표시를 하지 않습니다.
    expect(await screen.findByRole('alert')).toHaveTextContent('주문번호와 이메일이 맞는 주문이 없습니다.');
    expect(screen.getByRole('textbox', { name: /^주문번호/ })).not.toHaveAttribute('aria-invalid');

    // 이메일을 지우고 대문자로 다시 적습니다. 이메일은 대소문자를 가리지 않습니다.
    await user.clear(screen.getByRole('textbox', { name: /^이메일/ }));
    await user.type(screen.getByRole('textbox', { name: /^이메일/ }), 'GUEST@example.com');
    await user.click(screen.getByRole('button', { name: '주문 찾기' }));
    // 이번에는 찾아서 이동하고,
    await waitFor(() => expect(push).toHaveBeenCalledWith(`/orders/${order.id}`));
    // 받은 주문 키가 이 기기에 저장됩니다.
    expect(JSON.parse(localStorage.getItem('snb-order-keys-v1') ?? '{}')).toEqual({ [order.id]: order.accessKey });
  });
});
