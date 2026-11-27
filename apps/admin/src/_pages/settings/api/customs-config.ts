'use client';

import { useQuery } from '@tanstack/react-query';

import { api, useSaveMutation } from '@/shared/api';

import type { CustomsConfig } from '@snb/domain';

export const useCustomsConfig = () => useQuery({ queryKey: ['customs-config'], queryFn: () => api.getCustomsConfig() });

export function useSaveCustomsConfig() {
  return useSaveMutation<CustomsConfig, CustomsConfig>({
    mutationFn: (data) => api.saveCustomsConfig(data),
    invalidate: [['customs-config']],
    successMessage: '관세·환율 설정을 저장했습니다.',
  });
}
