// 'use client': TanStack Query 훅은 브라우저에서 동작합니다.
'use client';

// 읽기(useQuery)·바꾸기(useMutation)·캐시 다루기(useQueryClient) 훅입니다.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

// API 클라이언트와 실패 응답 오류 클래스입니다.
import { api, ApiRequestError } from '@/shared/api';

// 로그인 토큰 저장소입니다.
import { useSessionStore } from '../model/store';
// 저장된 토큰을 불러오는 훅입니다.
import { useSessionHydrated } from '../model/use-session-hydration';

// 요청·응답 본문 타입입니다(타입만 가져와 번들에 영향이 없습니다).
import type { AuthResponse, LoginBody, SignupBody } from '@snb/mocks';

// 캐시 이름표(queryKey)를 만드는 함수 모음입니다. 한곳에서 만들어야 오타로 서로 다른 캐시가 생기지 않습니다.
const sessionKeys = {
  // 토큰을 키에 넣어, 다른 회원으로 로그인하면 캐시도 따로 쓰게 합니다. `as const`는 배열을 고정된 튜플 타입으로 만듭니다.
  me: (token: string | null) => ['session', 'me', token] as const,
  orders: (token: string | null) => ['session', 'orders', token] as const,
};

/**
 * 로그인한 회원 정보를 읽습니다. 토큰이 없으면 요청하지 않고 data는 undefined입니다.
 */
export function useMe() {
  // 저장된 토큰을 아직 안 불러왔으면 불러옵니다(어느 화면에서 처음 불러도 되게).
  useSessionHydrated();
  // 선택자 `(state) => state.token`으로 필요한 값만 구독합니다. 다른 값이 바뀔 때는 다시 그리지 않습니다.
  const token = useSessionStore((state) => state.token);
  const setToken = useSessionStore((state) => state.setToken);
  return useQuery({
    queryKey: sessionKeys.me(token),
    // enabled가 false면 요청을 보내지 않습니다. 토큰이 있을 때만 켭니다.
    enabled: Boolean(token),
    // 실패해도 다시 시도하지 않습니다. 401은 다시 해도 같은 결과입니다.
    retry: false,
    queryFn: async () => {
      try {
        // 내 정보를 요청합니다.
        return await api.getMe();
      } catch (error) {
        // 세션이 만료됐을 때(401)만 토큰을 지웁니다. 페이지를 떠나며 끊긴 요청이나 네트워크 오류로는 로그아웃하지 않습니다.
        if (error instanceof ApiRequestError && error.status === 401) setToken(null);
        // 오류는 다시 던져 useQuery가 error 상태가 되게 합니다.
        throw error;
      }
    },
  });
}

/**
 * 내 주문 목록을 읽습니다. 로그인했을 때만 요청합니다.
 */
export function useMyOrders() {
  const token = useSessionStore((state) => state.token);
  return useQuery({
    queryKey: sessionKeys.orders(token),
    enabled: Boolean(token),
    queryFn: () => api.getMyOrders(),
  });
}

/**
 * 내 주문을 취소합니다. 재고와 주문 상세도 함께 새로 받습니다.
 */
export function useCancelOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    // 본문이 없는 요청이라 첫 인자는 undefined이고, 주소에 넣을 주문번호를 부호화해 넘깁니다.
    mutationFn: (id: string) => api.cancelMyOrder(undefined, { params: { id: encodeURIComponent(id) } }),
    // 취소하면 내 주문 목록·주문 상세·재고가 모두 바뀌므로 세 묶음을 낡았다고 표시합니다.
    onSuccess: () => {
      // queryKey의 앞부분만 줘도 그 아래 캐시(['session', …])가 모두 해당됩니다.
      void queryClient.invalidateQueries({ queryKey: ['session'] });
      void queryClient.invalidateQueries({ queryKey: ['orders'] });
      void queryClient.invalidateQueries({ queryKey: ['swords'] });
    },
  });
}

/**
 * 프로필 사진을 바꿉니다. file이 null이면 사진을 지웁니다.
 */
export function useUpdateAvatar() {
  const queryClient = useQueryClient();
  const token = useSessionStore((state) => state.token);
  return useMutation({
    mutationFn: async (file: Blob | null) => {
      // 저장할 사진 주소입니다. 사진을 지우는 경우에는 null 그대로 보냅니다.
      let avatarUrl: string | null = null;
      if (file) {
        // 파일은 FormData(파일 전송용 묶음)에 담아 보냅니다.
        const form = new FormData();
        form.append('file', file, 'avatar.jpg');
        // 올린 사진의 주소를 받습니다. 이미 선언한 변수에 구조 분해로 넣을 때는 문장 전체를 괄호로 감쌉니다.
        ({ url: avatarUrl } = await api.uploadImage(form));
      }
      // 받은 주소(또는 null)로 프로필을 고칩니다. 두 요청은 순서가 필요해 차례로 보냅니다.
      return api.updateProfile({ avatarUrl });
    },
    onSuccess: (user) => {
      // 응답으로 받은 회원 정보를 캐시에 바로 넣어, 다시 요청하지 않고 화면이 바뀌게 합니다.
      queryClient.setQueryData(sessionKeys.me(token), user);
      // 후기에 내 사진이 보이므로 후기 캐시도 새로 받게 합니다.
      void queryClient.invalidateQueries({ queryKey: ['reviews'] });
    },
  });
}

/**
 * 로그인과 가입은 "성공하면 토큰을 저장하고 회원 정보를 캐시에 넣는다"는 뒷부분이 같아서 한 함수로 묶었습니다.
 * <TBody>는 제네릭으로, 요청 본문 타입(로그인·가입)을 쓰는 쪽이 정합니다.
 */
function useStartSession<TBody>(start: (body: TBody) => Promise<AuthResponse>) {
  const setToken = useSessionStore((state) => state.setToken);
  const queryClient = useQueryClient();
  return useMutation({
    // 실제 요청 함수는 밖에서 받습니다.
    mutationFn: start,
    onSuccess: ({ token, user }) => {
      // 토큰을 저장합니다(API 클라이언트에도 전달됩니다).
      setToken(token);
      // 응답에 회원 정보가 함께 오므로 /me를 다시 요청하지 않게 캐시에 넣습니다.
      queryClient.setQueryData(sessionKeys.me(token), user);
    },
  });
}

// 로그인 훅입니다.
export const useLogin = () => useStartSession((body: LoginBody) => api.login(body));
// 가입 훅입니다. 가입하면 바로 로그인된 상태가 됩니다.
export const useSignup = () => useStartSession((body: SignupBody) => api.signup(body));

/**
 * 로그아웃합니다.
 */
export function useLogout() {
  const setToken = useSessionStore((state) => state.setToken);
  const queryClient = useQueryClient();
  return useMutation({
    // 서버(Mock)의 세션을 지웁니다.
    mutationFn: () => api.logout(undefined),
    // onSettled는 성공하든 실패하든 실행됩니다. 요청이 실패해도 이 기기에서는 로그아웃되어야 합니다.
    onSettled: () => {
      setToken(null);
      // 회원 관련 캐시를 지워 다음 사람이 앞 사람의 정보를 보지 못하게 합니다.
      queryClient.removeQueries({ queryKey: ['session'] });
    },
  });
}
