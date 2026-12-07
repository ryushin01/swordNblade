// 'use client': TanStack Query 훅은 브라우저에서 동작합니다.
'use client';

// 서버 데이터를 읽는 훅입니다. 로딩·오류·캐시를 대신 관리해 줍니다.
import { useQuery } from '@tanstack/react-query';

// API 클라이언트입니다.
import { api } from '@/shared/api';

// 도검과 분류의 타입입니다.
import type { Sword, SwordCategory } from '@snb/domain';

// 도검 캐시의 이름표(queryKey) 모음입니다. 모두 'swords'로 시작해, ['swords']만 낡았다고 표시해도 목록·상세가 함께 새로 받아집니다.
const swordKeys = {
  // 도검 캐시 전체를 가리키는 키입니다.
  all: ['swords'] as const,
  // 분류별 목록의 키입니다. 분류가 없으면 'all'로 둡니다.
  list: (category?: SwordCategory) => ['swords', 'list', category ?? 'all'] as const,
  // 도검 한 점의 키입니다.
  detail: (slug: string) => ['swords', 'detail', slug] as const,
};

/**
 * 서버가 시드로 먼저 그린 값(initialData)을 바로 보여 주고, 마운트하자마자 Mock API에서 다시 받아 바꿉니다.
 * 어드민에서 바꾼 가격·재고는 브라우저(localStorage)에만 있으므로, initialDataUpdatedAt을 0(아주 오래됨)으로 두어 항상 새로 받게 합니다.
 * <T>는 제네릭이라 목록(Sword[])에도 한 점(Sword)에도 같은 함수를 씁니다.
 */
const fromServer = <T>(initialData: T | undefined) =>
  // 서버가 준 값이 없으면 아무 옵션도 더하지 않습니다(빈 객체).
  initialData === undefined ? {} : { initialData, initialDataUpdatedAt: 0 };

/**
 * 도검 목록을 읽습니다. category를 주면 그 분류만 받습니다.
 */
export function useSwords(category?: SwordCategory, initialData?: Sword[]) {
  return useQuery({
    // 분류마다 캐시를 따로 둡니다.
    queryKey: swordKeys.list(category),
    // 분류가 있을 때만 쿼리 문자열(?category=)을 붙입니다.
    queryFn: () => api.getSwords(category ? { queries: { category } } : undefined),
    // 서버가 그려 준 값이 있으면 처음 값으로 씁니다. 객체를 펼쳐(...) 옵션에 합칩니다.
    ...fromServer(initialData),
  });
}

/**
 * 도검 한 점을 주소 이름(slug)으로 읽습니다.
 */
export function useSword(slug: string, initialData?: Sword) {
  return useQuery({
    queryKey: swordKeys.detail(slug),
    // slug를 주소에 넣을 수 있게 부호화합니다.
    queryFn: () => api.getSword({ params: { slug: encodeURIComponent(slug) } }),
    ...fromServer(initialData),
  });
}
