// 'use client': TanStack Query 훅은 브라우저에서 동작합니다.
'use client';

// 서버 데이터를 읽는 훅입니다.
import { useQuery } from '@tanstack/react-query';

// API 클라이언트와 "저장 요청 공통 훅"입니다.
import { api, useSaveMutation } from '@/shared/api';

// 주문 타입입니다.
import type { Order, OrderStatus } from '@snb/domain';

/**
 * 전체 주문 목록을 읽습니다.
 */
export const useOrders = () => useQuery({ queryKey: ['orders'], queryFn: () => api.getOrders() });

/**
 * 주문 상태를 바꿉니다. 성공하면 주문 목록·통계·상품(취소하면 재고가 돌아옴)을 새로 받습니다.
 */
export function useUpdateOrderStatus() {
  // <보낼 값의 타입, 결과의 타입>을 알려 줍니다.
  return useSaveMutation<{ id: string; status: OrderStatus }, Order>({
    // 바꿀 상태는 본문으로, 주문번호는 주소로 보냅니다.
    mutationFn: ({ id, status }) => api.updateOrderStatus({ status }, { params: { id } }),
    // 성공한 뒤 낡았다고 표시할 캐시들입니다.
    invalidate: [['orders'], ['stats'], ['swords']],
    successMessage: '주문 상태를 바꿨습니다.',
  });
}
