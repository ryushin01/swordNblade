// waitFor: 조건이 맞을 때까지 기다립니다. 비동기로 바뀌는 값을 확인할 때 씁니다.
import { screen, waitFor } from '@testing-library/react';
// MSW의 http·HttpResponse: 특정 요청의 응답을 테스트에서 바꿀 때 씁니다.
import { http, HttpResponse } from 'msw';

// Node용 Mock 서버입니다.
import { createMockServer } from '@snb/mocks/node';

// 제공자로 감싸 그리는 테스트 도우미입니다.
import { renderWithProviders } from '@/shared/lib/test';

// 토큰을 직접 넣고 확인하려고 저장소를 가져옵니다.
import { useSessionStore } from '../model/store';
// 테스트 대상 훅입니다.
import { useMe } from './queries';

// 훅의 상태(pending·success·error)를 글자로 보여 주는 작은 컴포넌트입니다.
function Probe() {
  const me = useMe();
  return <p>{me.status}</p>;
}

// API 요청은 axios(jsdom에서는 XMLHttpRequest)로 나가고, Node용 Mock 서버(MSW)가 가로챕니다.
const { server } = createMockServer();

// 서버를 켜고, 테스트마다 응답 규칙과 토큰을 되돌리고, 끝나면 끕니다.
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  server.resetHandlers();
  useSessionStore.getState().setToken(null);
});
afterAll(() => server.close());

describe('useMe', () => {
  it('세션이 만료되면(401) 토큰을 지운다', async () => {
    // Mock 서버가 모르는 토큰을 넣습니다. 서버는 401로 답합니다.
    useSessionStore.getState().setToken('expired');
    renderWithProviders(<Probe />);
    // 토큰이 지워질 때까지 기다립니다.
    await waitFor(() => expect(useSessionStore.getState().token).toBeNull());
  });

  it('네트워크 오류로는 로그아웃하지 않는다', async () => {
    // 이 테스트에서만 /api/auth/me가 네트워크 오류로 끝나게 합니다.
    server.use(http.get('*/api/auth/me', () => HttpResponse.error()));
    useSessionStore.getState().setToken('kept');
    renderWithProviders(<Probe />);
    // 요청은 실패하지만,
    expect(await screen.findByText('error')).toBeInTheDocument();
    // 토큰은 그대로 남아야 합니다(잠깐의 네트워크 문제로 로그아웃되지 않게).
    expect(useSessionStore.getState().token).toBe('kept');
  });
});
