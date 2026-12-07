// 그려진 화면에서 찾기(screen)와, 조건이 맞을 때까지 기다리기(waitFor)입니다.
import { screen, waitFor } from '@testing-library/react';

// Node용 Mock 서버입니다. 도검 목록과 관세 설정 요청에 답합니다.
import { createMockServer } from '@snb/mocks/node';

// 장바구니에 직접 값을 넣으려고 저장소를 가져옵니다.
import { useCartStore } from '@/entities/cart';
// 번역·서버 데이터 제공자로 감싸 그리는 도우미입니다.
import { renderWithProviders } from '@/shared/lib/test';

// 테스트 대상 훅입니다.
import { useCartQuote } from './use-cart-quote';

// 훅의 결과를 한 줄 글자로 보여 주는 작은 컴포넌트입니다: "ready 품목수 도검id들 총액이0보다큰지".
function Probe() {
  const quote = useCartQuote();
  if (quote.status !== 'ready') return <p>{quote.status}</p>;
  return (
    <p>
      {`ready ${quote.items.length} ${quote.items.map(({ sword }) => sword.id).join(',')} ${quote.estimate.totals.total > 0}`}
    </p>
  );
}

// Mock 서버와 그 데이터(db)입니다.
const { server, db } = createMockServer();

// 서버를 켜고, 테스트마다 응답 규칙·데이터·장바구니를 처음으로 되돌리고, 끝나면 끕니다.
beforeAll(() => {
  server.listen({ onUnhandledFrame: 'error' });
});
afterEach(() => {
  server.resetHandlers();
  db.reset();
  useCartStore.setState({ lines: [], destination: 'KR' });
});
afterAll(() => {
  server.close();
});

describe('useCartQuote', () => {
  it('장바구니 품목을 상품 정보와 합쳐 금액을 계산하고, 목록에 없는 상품은 뺀다', async () => {
    // 실제 도검 한 줄과, 목록에 없는 도검 한 줄을 담습니다.
    useCartStore.setState({
      lines: [
        { swordId: 'sw-001', quantity: 2 },
        { swordId: 'sold-out-and-removed', quantity: 1 },
      ],
      destination: 'KR',
    });
    renderWithProviders(<Probe />);
    // 없는 도검은 빠져 품목이 1개이고 총액이 계산됩니다.
    await waitFor(() => expect(screen.getByText(/^ready/)).toHaveTextContent('ready 1 sw-001 true'));
  });

  it('할인 중인 도검은 할인가로 계산한다', async () => {
    // Mock 데이터의 sw-003에 20% 할인을 붙입니다. db.write는 지금 상태를 받아 새 상태를 돌려주는 함수를 받습니다.
    db.write((state) => ({
      ...state,
      swords: state.swords.map((sword) => (sword.id === 'sw-003' ? { ...sword, discount: { rate: 20 } } : sword)),
    }));
    useCartStore.setState({ lines: [{ swordId: 'sw-003', quantity: 2 }], destination: 'KR' });
    // 이 테스트만의 표시용 컴포넌트입니다: "ready 판매가 정가 상품합계".
    function PriceProbe() {
      const quote = useCartQuote();
      if (quote.status !== 'ready') return <p>{quote.status}</p>;
      const [item] = quote.items;
      return <p>{`ready ${item?.pricing.price} ${item?.pricing.listPrice} ${quote.estimate.totals.goods}`}</p>;
    }
    renderWithProviders(<PriceProbe />);
    // 980만 원의 20% 할인가 784만 원, 2개 합계 1,568만 원입니다.
    await waitFor(() => expect(screen.getByText(/^ready/)).toHaveTextContent('ready 7840000 9800000 15680000'));
  });

  it('저장된 배송 국가가 관세 표에 없으면(깨진 저장값) 멈추지 않고 대한민국으로 계산한다', async () => {
    // 표에 없는 국가 코드를 일부러 넣습니다. `as never`는 타입 검사를 피해 "깨진 저장값"을 흉내 내는 테스트용 표기입니다.
    useCartStore.setState({ lines: [{ swordId: 'sw-001', quantity: 1 }], destination: 'ZZ' as never });
    function DestinationProbe() {
      const quote = useCartQuote();
      return <p>{quote.status === 'ready' ? `ready ${quote.destination}` : quote.status}</p>;
    }
    renderWithProviders(<DestinationProbe />);
    // 멈추지 않고 대한민국(KR)으로 계산해야 합니다.
    await waitFor(() => expect(screen.getByText(/^ready/)).toHaveTextContent('ready KR'));
  });

  it('담은 뒤 품절되거나 재고가 줄면 줄마다 알리고 주문을 막는다', async () => {
    // sw-001은 품절(재고 0), sw-002는 재고 2로 만듭니다.
    db.write((state) => ({
      ...state,
      swords: state.swords.map((sword) =>
        sword.id === 'sw-001' ? { ...sword, stock: 0 } : sword.id === 'sw-002' ? { ...sword, stock: 2 } : sword,
      ),
    }));
    // 각각 1개·3개·1개를 담습니다. sw-002는 재고(2)보다 많이 담았습니다.
    useCartStore.setState({
      lines: [
        { swordId: 'sw-001', quantity: 1 },
        { swordId: 'sw-002', quantity: 3 },
        { swordId: 'sw-003', quantity: 1 },
      ],
      destination: 'KR',
    });
    // 줄마다 재고 문제를 글자로 보여 주는 컴포넌트입니다.
    function StockProbe() {
      const quote = useCartQuote();
      if (quote.status !== 'ready') return <p>{quote.status}</p>;
      const issues = quote.items.map(({ sword, stockIssue }) =>
        stockIssue
          ? `${sword.id}:${stockIssue.kind}${stockIssue.kind === 'short' ? stockIssue.stock : ''}`
          : `${sword.id}:ok`,
      );
      return <p>{`ready ${issues.join(' ')} blocked=${quote.blocked}`}</p>;
    }
    renderWithProviders(<StockProbe />);
    // 품절·재고 부족(남은 2)·정상 순서로 나오고, 주문이 막혀야 합니다.
    await waitFor(() =>
      expect(screen.getByText(/^ready/)).toHaveTextContent(
        'ready sw-001:sold-out sw-002:short2 sw-003:ok blocked=true',
      ),
    );
  });

  it('비어 있으면 품목 없이 준비된다', async () => {
    // 빈 장바구니는 품목 0개, 총액 0입니다.
    renderWithProviders(<Probe />);
    await waitFor(() => expect(screen.getByText(/^ready/)).toHaveTextContent('ready 0 false'));
  });
});
