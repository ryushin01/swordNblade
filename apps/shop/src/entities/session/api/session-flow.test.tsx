// 테스트용 QueryClient를 직접 만들려고 가져옵니다.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
// renderHook: 컴포넌트 없이 훅만 실행해 보는 도구입니다. act: 상태 변화를 화면에 반영시킨 뒤 넘어가게 합니다.
import { act, renderHook, waitFor } from '@testing-library/react';
// 특정 요청의 응답을 바꿀 때 씁니다.
import { http, HttpResponse } from 'msw';

// Node용 Mock 서버입니다.
import { createMockServer } from '@snb/mocks/node';

// 토큰을 확인하려고 저장소를 가져옵니다.
import { useSessionStore } from '../model/store';
// 테스트 대상 훅들입니다.
import { useCancelOrder, useLogin, useLogout, useMe, useMyOrders, useSignup, useUpdateAvatar } from './queries';

import type { ReactNode } from 'react';

// 느린 장비에서도 기다리도록 넉넉한 제한 시간입니다.
const SLOW = { timeout: 10_000 };

// API 요청은 axios(jsdom에서는 XMLHttpRequest)로 나가고, Node용 Mock 서버(MSW)가 가로챕니다.
// db는 Mock 서버의 데이터입니다. 테스트마다 처음 상태로 되돌립니다.
const { server, db } = createMockServer();

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  server.resetHandlers();
  db.reset();
  act(() => useSessionStore.getState().setToken(null));
});
afterAll(() => server.close());

// 테스트마다 새 캐시와, 훅을 감쌀 제공자(wrapper)를 만듭니다.
function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, wrapper };
}

// 테스트에 쓸 가상 회원입니다.
const member = { name: '김가상', email: 'flow@example.com', password: 'sword1234' };

// 시드 374점을 Mock 서버로 주고받아 부하가 큰 장비에서는 느리므로 넉넉히 기다립니다.
describe('회원 세션 흐름', { timeout: 30_000 }, () => {
  it('가입하면 토큰을 저장하고 회원 정보를 바로 채우며, 로그아웃하면 지운다', async () => {
    const { client, wrapper } = setup();
    // 세 훅을 한 번에 실행합니다. result.current에 최신 결과가 들어 있습니다.
    const { result } = renderHook(() => ({ signup: useSignup(), logout: useLogout(), me: useMe() }), { wrapper });

    // 가입합니다. mutateAsync는 끝날 때까지 기다릴 수 있는 Promise를 줍니다.
    await act(() => result.current.signup.mutateAsync(member));
    const token = useSessionStore.getState().token;
    // 토큰이 문자열로 저장됐는지 봅니다.
    expect(token).toEqual(expect.any(String));
    // 회원 정보가 채워질 때까지 기다립니다.
    await waitFor(() => expect(result.current.me.data?.email).toBe('flow@example.com'), SLOW);

    // 로그아웃합니다.
    await act(() => result.current.logout.mutateAsync());
    expect(useSessionStore.getState().token).toBeNull();
    // 화면에 붙어 있는 useMe의 캐시 항목 하나만 남습니다(지워진 뒤 새 키로 다시 만들어진 것).
    expect(client.getQueryCache().findAll({ queryKey: ['session'] })).toHaveLength(1);
  });

  it('로그인하면 내 주문을 받고, 내 주문을 취소할 수 있다', async () => {
    const { wrapper } = setup();
    // 먼저 가입해 회원을 만들고,
    const signup = renderHook(() => useSignup(), { wrapper });
    await act(() => signup.result.current.mutateAsync(member));
    // 로그아웃 상태로 되돌립니다.
    act(() => useSessionStore.getState().setToken(null));

    const { result } = renderHook(() => ({ login: useLogin(), orders: useMyOrders(), cancel: useCancelOrder() }), {
      wrapper,
    });
    // 같은 이메일·비밀번호로 로그인합니다.
    await act(() => result.current.login.mutateAsync({ email: member.email, password: member.password }));
    // 아직 주문이 없으므로 빈 목록입니다.
    await waitFor(() => expect(result.current.orders.data).toEqual([]), SLOW);
    // 없는 주문은 취소하지 못하고 오류(404)로 알립니다.
    await act(async () => {
      await expect(result.current.cancel.mutateAsync('SNB-20000101-9999')).rejects.toMatchObject({ status: 404 });
    });
  });

  it('틀린 비밀번호로는 토큰을 저장하지 않는다', async () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useLogin(), { wrapper });
    // 없는 계정으로 로그인하면 401로 거절됩니다.
    await act(async () => {
      await expect(
        result.current.mutateAsync({ email: 'none@example.com', password: 'wrong1234' }),
      ).rejects.toMatchObject({ status: 401 });
    });
    // 실패했으므로 토큰이 없어야 합니다.
    expect(useSessionStore.getState().token).toBeNull();
  });

  it('프로필 사진을 올리면 회원 정보에 사진 주소를 채우고, 지우면 비운다', async () => {
    const { client, wrapper } = setup();
    const signup = renderHook(() => useSignup(), { wrapper });
    await act(() => signup.result.current.mutateAsync(member));
    const token = useSessionStore.getState().token;
    const { result } = renderHook(() => useUpdateAvatar(), { wrapper });
    // jsdom의 XHR은 FormData 속 파일을 Mock 서버에 넘기지 못하므로, 올리기 응답만 흉내 냅니다(실제 올리기는 E2E가 봄).
    server.use(http.post('*/api/images', () => HttpResponse.json({ url: '/api/images/avatar-1' }, { status: 201 })));

    // 사진을 올리면 캐시의 회원 정보에 사진 주소가 들어갑니다.
    await act(() => result.current.mutateAsync(new Blob(['jpeg'], { type: 'image/jpeg' })));
    expect(client.getQueryData(['session', 'me', token])).toMatchObject({
      email: member.email,
      avatarUrl: '/api/images/avatar-1',
    });

    // null을 주면 사진을 지웁니다.
    await act(() => result.current.mutateAsync(null));
    expect(client.getQueryData(['session', 'me', token])).not.toHaveProperty('avatarUrl');
  });
});
