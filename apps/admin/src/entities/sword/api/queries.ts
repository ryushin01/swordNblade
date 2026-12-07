// 'use client': TanStack Query 훅은 브라우저에서 동작합니다.
'use client';

// 서버 데이터를 읽는 훅입니다.
import { useQuery } from '@tanstack/react-query';

// API 클라이언트와 저장 요청 공통 훅입니다.
import { api, useSaveMutation } from '@/shared/api';

// 도검 타입입니다.
import type { Sword } from '@snb/domain';

// 도검 캐시의 이름표입니다.
const swordKeys = { all: ['swords'] as const, detail: (id: string) => ['swords', id] as const };

/**
 * 전체 도검 목록을 읽습니다.
 */
export const useSwords = () => useQuery({ queryKey: swordKeys.all, queryFn: () => api.getSwords() });

/**
 * 도검 한 점을 읽습니다(id 또는 주소 이름).
 */
export const useSword = (id: string) =>
  useQuery({
    queryKey: swordKeys.detail(id),
    queryFn: () => api.getSword({ params: { slug: encodeURIComponent(id) } }),
  });

// 저장할 때 보내는 모양입니다. 새 상품은 id가 없으므로 id만 "있어도 되고 없어도 됨"으로 바꿉니다.
// Omit<Sword, 'id'>는 Sword에서 id를 뺀 타입이고, & { id?: string }으로 선택 속성을 다시 더합니다.
export type SwordInput = Omit<Sword, 'id'> & { id?: string };

/**
 * 상품을 저장합니다. id가 있으면 고치고(PUT), 없으면 새로 만듭니다(POST).
 */
export function useSaveSword(onSuccess?: (sword: Sword) => void) {
  return useSaveMutation<SwordInput, Sword>({
    mutationFn: (data) => (data.id ? api.updateSword(data, { params: { id: data.id } }) : api.createSword(data)),
    // 저장하면 목록과 대시보드 통계가 바뀝니다.
    invalidate: [swordKeys.all, ['stats']],
    successMessage: '상품을 저장했습니다.',
    onSuccess,
  });
}

/**
 * 상품을 삭제합니다.
 */
export function useDeleteSword() {
  return useSaveMutation<string, void>({
    mutationFn: (id) => api.deleteSword(undefined, { params: { id } }),
    invalidate: [swordKeys.all, ['stats']],
    successMessage: '상품을 삭제했습니다.',
  });
}

/**
 * 사진 한 장을 Mock API에 올리고 주소를 돌려받습니다.
 */
export async function uploadSwordImage(file: Blob): Promise<string> {
  // 파일은 FormData에 담아 보냅니다.
  const form = new FormData();
  form.append('file', file, 'photo.jpg');
  const { url } = await api.uploadImage(form);
  return url;
}
