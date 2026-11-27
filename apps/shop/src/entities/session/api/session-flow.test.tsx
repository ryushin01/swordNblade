import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';

import { createMockServer } from '@snb/mocks/node';

import { useSessionStore } from '../model/store';
import { useCancelOrder, useLogin, useLogout, useMe, useMyOrders, useSignup, useUpdateAvatar } from './queries';

import type { ReactNode } from 'react';

const SLOW = { timeout: 10_000 };

// API 요청은 axios(jsdom에서는 XMLHttpRequest)로 나가고, Node용 Mock 서버(MSW)가 가로챕니다.
const { server, db } = createMockServer();

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  server.resetHandlers();
  db.reset();
  act(() => useSessionStore.getState().setToken(null));
});
afterAll(() => server.close());

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, wrapper };
}

const member = { name: '김가상', email: 'flow@example.com', password: 'sword1234' };

// 시드 374점을 Mock 서버로 주고받아 부하가 큰 장비에서는 느리므로 넉넉히 기다립니다.
describe('회원 세션 흐름', { timeout: 30_000 }, () => {
  it('가입하면 토큰을 저장하고 회원 정보를 바로 채우며, 로그아웃하면 지운다', async () => {
    const { client, wrapper } = setup();
    const { result } = renderHook(() => ({ signup: useSignup(), logout: useLogout(), me: useMe() }), { wrapper });

    await act(() => result.current.signup.mutateAsync(member));
    const token = useSessionStore.getState().token;
    expect(token).toEqual(expect.any(String));
    await waitFor(() => expect(result.current.me.data?.email).toBe('flow@example.com'), SLOW);

    await act(() => result.current.logout.mutateAsync());
    expect(useSessionStore.getState().token).toBeNull();
    expect(client.getQueryCache().findAll({ queryKey: ['session'] })).toHaveLength(1);
  });

  it('로그인하면 내 주문을 받고, 내 주문을 취소할 수 있다', async () => {
    const { wrapper } = setup();
    const signup = renderHook(() => useSignup(), { wrapper });
    await act(() => signup.result.current.mutateAsync(member));
    act(() => useSessionStore.getState().setToken(null));

    const { result } = renderHook(() => ({ login: useLogin(), orders: useMyOrders(), cancel: useCancelOrder() }), {
      wrapper,
    });
    await act(() => result.current.login.mutateAsync({ email: member.email, password: member.password }));
    await waitFor(() => expect(result.current.orders.data).toEqual([]), SLOW);
    // 없는 주문은 취소하지 못하고 오류로 알립니다.
    await act(async () => {
      await expect(result.current.cancel.mutateAsync('SNB-20000101-9999')).rejects.toMatchObject({ status: 404 });
    });
  });

  it('틀린 비밀번호로는 토큰을 저장하지 않는다', async () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useLogin(), { wrapper });
    await act(async () => {
      await expect(
        result.current.mutateAsync({ email: 'none@example.com', password: 'wrong1234' }),
      ).rejects.toMatchObject({ status: 401 });
    });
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

    await act(() => result.current.mutateAsync(new Blob(['jpeg'], { type: 'image/jpeg' })));
    expect(client.getQueryData(['session', 'me', token])).toMatchObject({
      email: member.email,
      avatarUrl: '/api/images/avatar-1',
    });

    await act(() => result.current.mutateAsync(null));
    expect(client.getQueryData(['session', 'me', token])).not.toHaveProperty('avatarUrl');
  });
});
