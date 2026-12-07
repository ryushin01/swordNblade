// 'use client': 훅이라 브라우저에서 동작합니다.
'use client';

// 캐시 이름표 타입과 바꾸기·캐시 다루기 훅입니다.
import { type QueryKey, useMutation, useQueryClient } from '@tanstack/react-query';
// 전역 알림(message)을 쓰려고 가져옵니다.
import { App } from 'antd';

// 실패 응답 오류 클래스입니다.
import { ApiRequestError } from '@snb/api';

/**
 * 저장 요청 공통 훅입니다. 보낼 데이터를 mutate(data)로 직접 넘기고,
 * 끝나면 관련 쿼리를 새로 받아 오며 결과를 메시지로 알립니다.
 * 어드민의 저장·삭제·상태 변경이 모두 "요청 → 성공 알림 → 목록 새로 받기 / 실패 알림"이라 한 곳에 모았습니다.
 */
export function useSaveMutation<TData, TResult>(options: {
  // 실제 요청 함수입니다.
  mutationFn: (data: TData) => Promise<TResult>;
  // 성공한 뒤 새로 받을 캐시들입니다.
  invalidate: QueryKey[];
  // 성공했을 때 보여 줄 문구입니다.
  successMessage: string;
  // 새로 받기까지 끝난 뒤 더 할 일(화면 이동 등)입니다.
  onSuccess?: (result: TResult) => void;
}) {
  // 캐시를 다루는 도구와, Ant Design의 알림 기능입니다.
  const queryClient = useQueryClient();
  const { message } = App.useApp();
  return useMutation({
    mutationFn: options.mutationFn,
    onSuccess: async (result) => {
      // 저장은 끝났으므로 결과를 먼저 알립니다. 목록 새로 받기는 그 뒤에 기다려,
      // 새 값이 올 때까지 isPending을 유지해 옛 값이 잠깐 다시 보이지 않게 합니다.
      void message.success(options.successMessage);
      // 여러 캐시를 동시에 새로 받고 모두 끝나길 기다립니다.
      await Promise.all(options.invalidate.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
      options.onSuccess?.(result);
    },
    onError: (error) => {
      // Mock API가 알려 준 문구가 있으면 그것을, 아니면 일반 문구를 보여 줍니다.
      void message.error(error instanceof ApiRequestError ? error.message : '저장하지 못했습니다. 다시 시도해 주세요.');
    },
  });
}
