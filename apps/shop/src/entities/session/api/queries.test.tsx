import { screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';

import { createMockServer } from '@snb/mocks/node';

import { renderWithProviders } from '@/shared/lib/test';

import { useSessionStore } from '../model/store';
import { useMe } from './queries';

function Probe() {
  const me = useMe();
  return <p>{me.status}</p>;
}

// API 요청은 axios(jsdom에서는 XMLHttpRequest)로 나가고, Node용 Mock 서버(MSW)가 가로챕니다.
const { server } = createMockServer();

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  server.resetHandlers();
  useSessionStore.getState().setToken(null);
});
afterAll(() => server.close());

describe('useMe', () => {
  it('세션이 만료되면(401) 토큰을 지운다', async () => {
    useSessionStore.getState().setToken('expired');
    renderWithProviders(<Probe />);
    await waitFor(() => expect(useSessionStore.getState().token).toBeNull());
  });

  it('네트워크 오류로는 로그아웃하지 않는다', async () => {
    server.use(http.get('*/api/auth/me', () => HttpResponse.error()));
    useSessionStore.getState().setToken('kept');
    renderWithProviders(<Probe />);
    expect(await screen.findByText('error')).toBeInTheDocument();
    expect(useSessionStore.getState().token).toBe('kept');
  });
});
