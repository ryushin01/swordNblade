// 'use client': TanStack Query 훅은 브라우저에서 동작합니다.
'use client';

// 서버 데이터를 읽는 훅입니다.
import { useQuery } from '@tanstack/react-query';

// API 클라이언트입니다.
import { api } from '@/shared/api';

/**
 * 대시보드 통계(상품 수·재고 부족·주문 수·허가 대기·매출)를 읽습니다. 대시보드에서만 써서 이 페이지 슬라이스에 둡니다.
 */
export const useStats = () => useQuery({ queryKey: ['stats'], queryFn: () => api.getStats() });
