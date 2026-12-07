// 'use client': QueryClient를 state로 들고 이벤트를 듣는 클라이언트 컴포넌트입니다.
'use client';

// useState: QueryClient를 한 번만 만들어 들고 있습니다.
import { type ReactNode, useState } from 'react';
// TanStack Query의 캐시 본체와 제공자입니다.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
// App: message·modal 같은 전역 알림을 훅으로 쓰게 해 주는 Ant Design 껍데기, ConfigProvider: 테마·언어 설정 제공자입니다.
import { App, ConfigProvider } from 'antd';
// Ant Design 컴포넌트의 문구(달력·페이지네이션 등)를 한국어로 바꿉니다.
import koKR from 'antd/locale/ko_KR';

// 다른 탭의 저장소 변경을 듣는 공용 훅입니다.
import { useStorageChange } from '@snb/react-kit';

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
  // 다른 탭(어드민·쇼핑몰)이 Mock 데이터를 바꾸면 띄워 둔 질의를 모두 낡았다고 표시해 다시 받습니다.
  // 이미 열려 있는 탭도 바뀐 가격·재고·관세율·주문을 새로고침 없이 보여 줍니다. void는 "결과를 기다리지 않는다"는 표시입니다.
  useStorageChange(SITE.mockStorageKey, () => void queryClient.invalidateQueries());
  return (
    // 기본 테마에서 명도 대비(4.5:1)가 모자란 토큰만 진하게 바꾼 테마입니다(Storybook과 같은 값).
    <ConfigProvider locale={koKR} theme={ADMIN_THEME}>
      <App>
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      </App>
    </ConfigProvider>
  );
}
