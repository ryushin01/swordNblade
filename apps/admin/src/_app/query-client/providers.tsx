// 'use client': QueryClient를 state로 들고 이벤트를 듣는 클라이언트 컴포넌트입니다.
'use client';

// useEffectEvent(React 19.2): effect 안에서 부르되 항상 최신 값을 읽는 함수를 만드는 훅입니다.
import { type ReactNode, useEffect, useEffectEvent, useState } from 'react';
// TanStack Query의 캐시 본체와 제공자입니다.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
// App: message·modal 같은 전역 알림을 훅으로 쓰게 해 주는 Ant Design 껍데기, ConfigProvider: 테마·언어 설정 제공자입니다.
import { App, ConfigProvider } from 'antd';
// Ant Design 컴포넌트의 문구(달력·페이지네이션 등)를 한국어로 바꿉니다.
import koKR from 'antd/locale/ko_KR';

// 어드민 테마와 공통 설정입니다.
import { ADMIN_THEME, SITE } from '@/shared/config';

// 날짜 라이브러리(dayjs)의 한국어 설정입니다. 날짜 선택기의 요일·월 이름에 쓰입니다.
import 'dayjs/locale/ko';

/**
 * 어드민 전체에 서버 데이터·테마·알림 기능을 내려 주는 제공자입니다.
 */
export function Providers({ children }: { children: ReactNode }) {
  // QueryClient는 다시 그려도 같은 것 하나여야 하므로 useState의 지연 초기화로 한 번만 만듭니다.
  const [queryClient] = useState(
    () =>
      new QueryClient({ defaultOptions: { queries: { staleTime: 10_000, retry: 1, refetchOnWindowFocus: false } } }),
  );
  // 같은 브라우저의 쇼핑몰 탭이 주문하거나 회원이 가입하면(Mock 데이터 변경) 이 탭의 목록·통계를 다시 받습니다.
  // useEffectEvent로 만든 함수는 effect의 의존성이 아니라서, 아래 effect는 []로 한 번만 연결하면서도 늘 최신 값을 씁니다.
  const onMockDataChange = useEffectEvent((event: StorageEvent) => {
    if (event.key === SITE.mockStorageKey || event.key === null) void queryClient.invalidateQueries();
  });
  // 마운트할 때 한 번 storage 이벤트를 듣기 시작합니다.
  useEffect(() => {
    // Effect Event는 effect 안에서 불러서 써야 하므로 리스너를 한 겹 감쌉니다.
    const onStorage = (event: StorageEvent) => onMockDataChange(event);
    window.addEventListener('storage', onStorage);
    // 정리 함수: 사라질 때 듣기를 풉니다.
    return () => window.removeEventListener('storage', onStorage);
  }, []);
  return (
    // 기본 테마에서 명도 대비(4.5:1)가 모자란 토큰만 진하게 바꾼 테마입니다(Storybook과 같은 값).
    <ConfigProvider locale={koKR} theme={ADMIN_THEME}>
      <App>
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      </App>
    </ConfigProvider>
  );
}
