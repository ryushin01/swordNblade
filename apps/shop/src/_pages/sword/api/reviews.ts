'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/shared/api';

const reviewKey = (slug: string) => ['reviews', slug] as const;

export const useReviews = (slug: string) =>
  useQuery({
    queryKey: reviewKey(slug),
    queryFn: () => api.getReviews({ params: { slug: encodeURIComponent(slug) } }),
  });

export function useCreateReview(slug: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { rating: number; text: string }) =>
      api.createReview(body, { params: { slug: encodeURIComponent(slug) } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: reviewKey(slug) }),
  });
}
