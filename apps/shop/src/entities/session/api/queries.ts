'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api, ApiRequestError } from '@/shared/api';

import { useSessionStore } from '../model/store';
import { useSessionHydrated } from '../model/use-session-hydration';

import type { AuthResponse, LoginBody, SignupBody } from '@snb/mocks';

const sessionKeys = {
  me: (token: string | null) => ['session', 'me', token] as const,
  orders: (token: string | null) => ['session', 'orders', token] as const,
};

/** 로그인한 회원. 토큰이 없으면 요청하지 않고 null입니다. */
export function useMe() {
  useSessionHydrated();
  const token = useSessionStore((state) => state.token);
  const setToken = useSessionStore((state) => state.setToken);
  return useQuery({
    queryKey: sessionKeys.me(token),
    enabled: Boolean(token),
    retry: false,
    queryFn: async () => {
      try {
        return await api.getMe();
      } catch (error) {
        // 세션이 만료됐을 때(401)만 토큰을 지웁니다. 페이지를 떠나며 끊긴 요청이나 네트워크 오류로는 로그아웃하지 않습니다.
        if (error instanceof ApiRequestError && error.status === 401) setToken(null);
        throw error;
      }
    },
  });
}

export function useMyOrders() {
  const token = useSessionStore((state) => state.token);
  return useQuery({
    queryKey: sessionKeys.orders(token),
    enabled: Boolean(token),
    queryFn: () => api.getMyOrders(),
  });
}

/** 내 주문 취소. 재고와 주문 상세도 함께 새로 받습니다. */
export function useCancelOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.cancelMyOrder(undefined, { params: { id: encodeURIComponent(id) } }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['session'] });
      void queryClient.invalidateQueries({ queryKey: ['orders'] });
      void queryClient.invalidateQueries({ queryKey: ['swords'] });
    },
  });
}

/** 프로필 사진 바꾸기. file이 null이면 지웁니다. */
export function useUpdateAvatar() {
  const queryClient = useQueryClient();
  const token = useSessionStore((state) => state.token);
  return useMutation({
    mutationFn: async (file: Blob | null) => {
      let avatarUrl: string | null = null;
      if (file) {
        const form = new FormData();
        form.append('file', file, 'avatar.jpg');
        ({ url: avatarUrl } = await api.uploadImage(form));
      }
      return api.updateProfile({ avatarUrl });
    },
    onSuccess: (user) => {
      queryClient.setQueryData(sessionKeys.me(token), user);
      void queryClient.invalidateQueries({ queryKey: ['reviews'] });
    },
  });
}

function useStartSession<TBody>(start: (body: TBody) => Promise<AuthResponse>) {
  const setToken = useSessionStore((state) => state.setToken);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: start,
    onSuccess: ({ token, user }) => {
      setToken(token);
      queryClient.setQueryData(sessionKeys.me(token), user);
    },
  });
}

export const useLogin = () => useStartSession((body: LoginBody) => api.login(body));
export const useSignup = () => useStartSession((body: SignupBody) => api.signup(body));

export function useLogout() {
  const setToken = useSessionStore((state) => state.setToken);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.logout(undefined),
    onSettled: () => {
      setToken(null);
      queryClient.removeQueries({ queryKey: ['session'] });
    },
  });
}
