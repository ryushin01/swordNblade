// 'use client': TanStack Query 훅은 브라우저에서 동작합니다.
'use client';

// 읽기·바꾸기·캐시 다루기 훅입니다.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

// API 클라이언트입니다.
import { api } from '@/shared/api';

// 후기 캐시의 이름표입니다. 도검마다 따로 둡니다.
const reviewKey = (slug: string) => ['reviews', slug] as const;

/**
 * 도검 한 점의 후기 목록을 읽습니다. 상세 화면에서만 쓰여 이 페이지 슬라이스에 둡니다.
 */
export const useReviews = (slug: string) =>
  useQuery({
    queryKey: reviewKey(slug),
    // 주소 이름(slug)을 주소에 넣을 수 있게 부호화합니다.
    queryFn: () => api.getReviews({ params: { slug: encodeURIComponent(slug) } }),
  });

/**
 * 후기를 씁니다. 성공하면 그 도검의 후기 목록을 새로 받습니다.
 */
export function useCreateReview(slug: string) {
  const queryClient = useQueryClient();
  return useMutation({
    // 별점과 글을 보냅니다.
    mutationFn: (body: { rating: number; text: string }) =>
      api.createReview(body, { params: { slug: encodeURIComponent(slug) } }),
    // invalidateQueries가 돌려주는 Promise를 그대로 돌려주면, 목록을 다시 받을 때까지 mutation이 '진행 중'으로 남습니다.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: reviewKey(slug) }),
  });
}
