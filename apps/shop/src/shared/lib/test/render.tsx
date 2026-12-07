// 번역(useTranslations)을 쓰는 컴포넌트는 이 제공자 안에 있어야 합니다.
import { NextIntlClientProvider } from 'next-intl';
// 서버 데이터를 다루는 TanStack Query의 클라이언트와 제공자입니다.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
// Testing Library의 render: 컴포넌트를 가짜 브라우저(jsdom)에 그립니다.
import { render } from '@testing-library/react';

// 실제 번역 파일을 그대로 씁니다. 테스트가 사용자가 보는 글자로 요소를 찾기 때문입니다.
import en from '@/shared/i18n/messages/en.json';
import ko from '@/shared/i18n/messages/ko.json';

// 타입만 가져옵니다.
import type { ReactElement } from 'react';

// 언어 코드로 번역을 고르는 표입니다.
const MESSAGES = { ko, en };

/**
 * 테스트마다 새 QueryClient와 번역(기본 한국어)으로 감싸 렌더합니다.
 * 컴포넌트가 실제 앱에서 기대하는 제공자(번역·서버 데이터)를 테스트에서도 똑같이 깔아 주는 도우미입니다.
 */
export function renderWithProviders(ui: ReactElement, { locale = 'ko' }: { locale?: 'ko' | 'en' } = {}) {
  // 테스트마다 새로 만들어 캐시가 서로 섞이지 않게 합니다. retry를 끄면 실패를 기다리지 않고 바로 확인할 수 있습니다.
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(
    // 시간대를 고정해 날짜 글자가 실행하는 컴퓨터에 따라 달라지지 않게 합니다.
    <NextIntlClientProvider locale={locale} messages={MESSAGES[locale]} timeZone="Asia/Seoul">
      <QueryClientProvider client={client}>{ui}</QueryClientProvider>
    </NextIntlClientProvider>,
  );
}
