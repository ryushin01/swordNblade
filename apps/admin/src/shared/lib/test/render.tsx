// 컴포넌트를 TanStack Query 제공자로 감싸 그려 주는 테스트 도우미입니다.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';

import type { ReactElement } from 'react';

/** 테스트마다 새 QueryClient로 감싸 렌더합니다. */
export function renderWithQuery(ui: ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}
