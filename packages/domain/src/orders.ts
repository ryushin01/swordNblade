// 주문 상태 타입입니다.
import type { OrderStatus } from './types';

/**
 * 출고 전이라 회원이 직접 취소할 수 있는 상태입니다.
 */
const CUSTOMER_CANCELLABLE: OrderStatus[] = ['paid', 'permit-review', 'preparing'];

/**
 * 회원이 직접 취소할 수 있는 주문인지 봅니다. 화면(버튼 보이기)과 Mock 서버(요청 허용)가 같은 함수를 씁니다.
 */
export const canCustomerCancel = (status: OrderStatus): boolean => CUSTOMER_CANCELLABLE.includes(status);
