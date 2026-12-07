// 'use client': QueryClient를 state로 들고 이벤트를 듣는 클라이언트 컴포넌트입니다.
'use client';

// useState: QueryClient를 한 번만 만들어 들고 있습니다. useEffect: 하이드레이션이 끝났다는 표시를 답니다.
import { type ReactNode, useEffect, useState } from 'react';
// TanStack Query의 캐시 본체(QueryClient)와 그것을 아래로 내려 주는 제공자입니다.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// 다른 탭의 저장소 변경을 듣는 공용 훅입니다.
import { useStorageChange } from '@snb/react-kit';

// 저장소 키 모음입니다.
import { SITE } from '@/shared/config';

/**
 * 앱 전체에 TanStack Query를 내려 주는 제공자입니다. 다른 탭의 Mock 데이터 변경도 여기서 듣습니다.
 */
export function Providers({ children }: { children: ReactNode }) {
  // QueryClient는 컴포넌트가 다시 그려져도 "같은 것 하나"여야 합니다(새로 만들면 캐시가 사라짐).
  // useState에 함수를 주면 처음 한 번만 실행됩니다(지연 초기화). 모듈 변수에 두지 않는 이유는 서버에서 요청끼리 캐시가 섞이지 않게 하기 위해서입니다.
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          // staleTime 30초: 그 안에는 다시 받지 않습니다. retry 1: 실패하면 한 번만 더 시도합니다. 창에 돌아올 때마다 다시 받지는 않습니다.
          queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false },
        },
      }),
  );
  // 다른 탭(어드민·쇼핑몰)이 Mock 데이터를 바꾸면 띄워 둔 질의를 모두 낡았다고 표시해 다시 받습니다.
  // 이미 열려 있는 탭도 바뀐 가격·재고·관세율·주문을 새로고침 없이 보여 줍니다. void는 "결과를 기다리지 않는다"는 표시입니다.
  useStorageChange(SITE.mockStorageKey, () => void queryClient.invalidateQueries());
  // 화면에 동작이 붙었다(하이드레이션이 끝났다)는 표시입니다. E2E가 이 표시를 본 뒤에 조작해, 느린 환경에서 클릭이 무시되거나
  // 고른 값이 하이드레이션으로 되돌아가는 일을 막습니다(e2e/support.ts의 gotoHydrated).
  // effect는 브라우저에서 hydrate가 끝난 뒤에만 실행되므로 "동작이 붙었다"는 신호로 쓸 수 있습니다.
  useEffect(() => {
    // <html data-hydrated="">가 됩니다.
    document.documentElement.dataset.hydrated = '';
  }, []);
  // 아래의 모든 컴포넌트가 useQuery·useMutation을 쓸 수 있게 됩니다.
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
