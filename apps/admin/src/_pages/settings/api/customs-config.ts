// 'use client': TanStack Query 훅은 브라우저에서 동작합니다.
'use client';

// 서버 데이터를 읽는 훅입니다.
import { useQuery } from '@tanstack/react-query';

// API 클라이언트와 저장 요청 공통 훅입니다.
import { api, useSaveMutation } from '@/shared/api';

// 관세 설정 타입입니다.
import type { CustomsConfig } from '@snb/domain';

/**
 * 관세·환율 설정을 읽습니다.
 */
export const useCustomsConfig = () => useQuery({ queryKey: ['customs-config'], queryFn: () => api.getCustomsConfig() });

/**
 * 관세·환율 설정을 저장합니다. 성공하면 설정을 새로 받습니다.
 */
export function useSaveCustomsConfig() {
  return useSaveMutation<CustomsConfig, CustomsConfig>({
    mutationFn: (data) => api.saveCustomsConfig(data),
    invalidate: [['customs-config']],
    successMessage: '관세·환율 설정을 저장했습니다.',
  });
}
