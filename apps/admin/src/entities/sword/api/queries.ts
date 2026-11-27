'use client';

import { useQuery } from '@tanstack/react-query';

import { api, useSaveMutation } from '@/shared/api';

import type { Sword } from '@snb/domain';

const swordKeys = { all: ['swords'] as const, detail: (id: string) => ['swords', id] as const };

export const useSwords = () => useQuery({ queryKey: swordKeys.all, queryFn: () => api.getSwords() });

export const useSword = (id: string) =>
  useQuery({
    queryKey: swordKeys.detail(id),
    queryFn: () => api.getSword({ params: { slug: encodeURIComponent(id) } }),
  });

export type SwordInput = Omit<Sword, 'id'> & { id?: string };

export function useSaveSword(onSuccess?: (sword: Sword) => void) {
  return useSaveMutation<SwordInput, Sword>({
    mutationFn: (data) => (data.id ? api.updateSword(data, { params: { id: data.id } }) : api.createSword(data)),
    invalidate: [swordKeys.all, ['stats']],
    successMessage: '상품을 저장했습니다.',
    onSuccess,
  });
}

export function useDeleteSword() {
  return useSaveMutation<string, void>({
    mutationFn: (id) => api.deleteSword(undefined, { params: { id } }),
    invalidate: [swordKeys.all, ['stats']],
    successMessage: '상품을 삭제했습니다.',
  });
}

/** 사진 한 장을 Mock API에 올리고 주소를 돌려받습니다. */
export async function uploadSwordImage(file: Blob): Promise<string> {
  const form = new FormData();
  form.append('file', file, 'photo.jpg');
  const { url } = await api.uploadImage(form);
  return url;
}
