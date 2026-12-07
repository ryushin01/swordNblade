// 훅 테스트용 제공자(QueryClient + Ant Design App)를 만드는 도우미입니다. renderHook의 wrapper로 넘깁니다.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { App } from 'antd';

import type { ReactNode } from 'react';

/** 훅 테스트용 감싸개: 새 QueryClient와 Ant Design App(메시지)을 둡니다. */
export function createQueryWrapper() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={client}>
        <App>{children}</App>
      </QueryClientProvider>
    );
  }
  return { client, wrapper: Wrapper };
}
