'use client';

import { useQuery } from '@tanstack/react-query';

import { api } from '@/shared/api';

export const useStats = () => useQuery({ queryKey: ['stats'], queryFn: () => api.getStats() });
