'use client';

import { useQuery } from '@tanstack/react-query';

import { api } from '@/shared/api';

export function useCustomsConfig() {
  return useQuery({
    queryKey: ['customs-config'],
    queryFn: () => api.getCustomsConfig(),
    staleTime: 5 * 60 * 1000,
  });
}
