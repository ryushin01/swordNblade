// Mock DB 상태와 도메인 타입입니다.
import type { DbState } from './db';
import type { Order, OrderActor, OrderStatus, Sword } from '@snb/domain';

/**
 * 영어 이름을 남기기 전에 만든 주문은 지금 도검 목록에서 영어 이름을 채웁니다. 목록에 없는 도검은 그대로 둡니다.
 */
export function withEnglishNames(order: Order, swords: readonly Sword[]): Order {
  // 모든 줄에 이미 영어 이름이 있으면 그대로 돌려줍니다(새 객체를 만들지 않음).
  if (order.lines.every((line) => line.nameEn)) return order;
  return {
    ...order,
    lines: order.lines.map((line) => {
      if (line.nameEn) return line;
      const nameEn = swords.find((sword) => sword.id === line.swordId)?.nameEn;
      return nameEn ? { ...line, nameEn } : line;
    }),
  };
}

/**
 * 응답에 실을 주문에서 주문 키를 뺍니다. 주문 키는 주문할 때와 비회원 주문 조회 응답에만 싣습니다.
 */
export function withoutAccessKey(order: Order): Order {
  // 원본을 고치지 않게 복사한 뒤 속성을 지웁니다.
  const copy = { ...order };
  delete copy.accessKey;
  return copy;
}

/**
 * 주문의 상태를 바꾸면서 "누가 언제 어떤 상태로 바꿨는지"를 이력 끝에 덧붙입니다.
 * 원본을 고치지 않고 새 주문 객체를 돌려줍니다. 이력이 없던 예전 주문은 이 변경부터 기록이 시작됩니다.
 */
export function withStatus(order: Order, status: OrderStatus, by: OrderActor, at = new Date().toISOString()): Order {
  return { ...order, status, history: [...(order.history ?? []), { status, at, by }] };
}

/**
 * 주문 수량만큼 재고를 되돌립니다(sign 1) 또는 다시 뺍니다(sign -1). 지워진 도검은 건너뜁니다.
 * 상태를 직접 고치지 않고 바뀐 새 상태를 돌려줍니다(불변). DB의 write가 이 값을 저장합니다.
 */
function moveStock(state: DbState, order: Order, sign: 1 | -1): DbState {
  return {
    ...state,
    swords: state.swords.map((sword) => {
      // 이 도검이 주문에 몇 점 들어 있는지 셉니다.
      const quantity = order.lines
        .filter((line) => line.swordId === sword.id)
        .reduce((sum, line) => sum + line.quantity, 0);
      // 들어 있으면 재고를 바꾼 새 객체를, 아니면 원래 객체를 그대로 씁니다.
      return quantity ? { ...sword, stock: sword.stock + sign * quantity } : sword;
    }),
  };
}

/**
 * 주문을 취소하면서 재고를 되돌립니다.
 */
export function cancelOrderInState(state: DbState, order: Order, by: OrderActor): DbState {
  return {
    ...moveStock(state, order, 1),
    orders: state.orders.map((item) => (item.id === order.id ? withStatus(item, 'cancelled', by) : item)),
  };
}

/**
 * 취소한 주문을 되살릴 때 재고가 모자란 도검의 이름을 알려 줍니다. 충분하면 undefined입니다.
 */
export function reviveShortage(state: DbState, order: Order): string | undefined {
  return order.lines.find((line) => {
    const sword = state.swords.find((item) => item.id === line.swordId);
    return sword && sword.stock < line.quantity;
  })?.name;
}

/**
 * 취소한 주문을 되살리면서 재고를 다시 뺍니다.
 */
export function reviveOrderInState(state: DbState, order: Order, status: Order['status'], by: OrderActor): DbState {
  return {
    ...moveStock(state, order, -1),
    orders: state.orders.map((item) => (item.id === order.id ? withStatus(item, status, by) : item)),
  };
}
