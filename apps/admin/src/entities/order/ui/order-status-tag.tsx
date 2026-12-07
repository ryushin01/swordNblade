// 색 점과 글자를 함께 보여 주는 Ant Design 컴포넌트입니다.
import { Badge } from 'antd';

// 주문 상태의 한국어 이름표와 타입입니다.
import { ORDER_STATUS_LABEL, type OrderStatus } from '@snb/domain';

/**
 * 상태별 점 색입니다. 색 점은 보조 표시이고 상태는 글자로 읽힙니다(색만으로 구분하지 않음).
 * Record<OrderStatus, string>이라 상태가 새로 생기면 색을 빠뜨렸을 때 타입 오류로 알려 줍니다.
 */
const COLOR: Record<OrderStatus, string> = {
  paid: '#0958d9',
  'permit-review': '#ad6800',
  preparing: '#006d75',
  shipped: '#1d39c4',
  delivered: '#237804',
  cancelled: '#8c8c8c',
};

/**
 * 주문 상태 표시입니다.
 */
export function OrderStatusTag({ status }: { status: OrderStatus }) {
  return <Badge color={COLOR[status]} text={ORDER_STATUS_LABEL[status]} />;
}
