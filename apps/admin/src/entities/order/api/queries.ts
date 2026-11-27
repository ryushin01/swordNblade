'use client';

import { useQuery } from '@tanstack/react-query';

import { api, useSaveMutation } from '@/shared/api';

import type { Order, OrderStatus } from '@snb/domain';

export const useOrders = () => useQuery({ queryKey: ['orders'], queryFn: () => api.getOrders() });

export function useUpdateOrderStatus() {
  return useSaveMutation<{ id: string; status: OrderStatus }, Order>({
    mutationFn: ({ id, status }) => api.updateOrderStatus({ status }, { params: { id } }),
    invalidate: [['orders'], ['stats'], ['swords']],
    successMessage: '주문 상태를 바꿨습니다.',
  });
}
