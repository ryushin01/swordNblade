// 'use client': TanStack Query 훅은 브라우저에서 동작합니다.
'use client';

// 서버 데이터를 읽는 훅입니다.
import { useQuery } from '@tanstack/react-query';

// API 클라이언트입니다.
import { api } from '@/shared/api';

/**
 * 관세 설정(국가별 관세율·부가세율·면세 한도·환율)을 읽습니다. 어드민에서 바꿀 수 있는 값입니다.
 */
export function useCustomsConfig() {
  return useQuery({
    // 주문이 '금액이 바뀜'으로 거절되면 이 키를 낡았다고 표시해 새로 받습니다(entities/order).
    queryKey: ['customs-config'],
    queryFn: () => api.getCustomsConfig(),
    // 5분 동안은 "신선한 값"으로 보고 다시 받지 않습니다. 자주 바뀌지 않는 설정이기 때문입니다.
    staleTime: 5 * 60 * 1000,
  });
}
