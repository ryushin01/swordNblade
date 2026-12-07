// 스토리도 실제 앱처럼 번역과 서버 데이터 제공자 안에서 그립니다.
import { NextIntlClientProvider } from 'next-intl';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// 실제 번역 파일을 씁니다.
import en from '../src/shared/i18n/messages/en.json';
import ko from '../src/shared/i18n/messages/ko.json';

import type { Preview } from '@storybook/nextjs-vite';

// 앱의 전역 스타일을 스토리에도 적용합니다.
import '../src/_app/styles/globals.css';
// 한글: 화면 글자만 담은 KoPub바탕(OFL판, SnbBatang). 스토리에만 있는 드문 글자는 운영체제 명조로 보입니다.
import '../src/_app/styles/fonts/snb-batang.css';

// 모든 스토리가 함께 쓰는 QueryClient입니다. 실패해도 다시 시도하지 않습니다.
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
const MESSAGES = { ko, en } as const;

// 모든 스토리에 적용되는 전역 설정입니다.
const preview: Preview = {
  parameters: {
    // 스토리를 화면 가운데에 두고, 배경을 사이트의 벽 색으로 맞춥니다.
    layout: 'centered',
    backgrounds: { default: 'wall', values: [{ name: 'wall', value: '#dddcd7' }] },
    // Next.js App Router 환경(next/navigation 등)을 흉내 냅니다.
    nextjs: { appDirectory: true },
    // 접근성 위반이 있으면 스토리 테스트를 실패로 처리합니다.
    a11y: { test: 'error' },
  },
  // 도구 막대에서 언어를 바꿔 볼 수 있습니다.
  globalTypes: {
    locale: {
      description: '화면 언어',
      toolbar: {
        title: '언어',
        icon: 'globe',
        items: [
          { value: 'ko', title: '한국어' },
          { value: 'en', title: 'English' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { locale: 'ko' },
  // decorators: 모든 스토리를 감싸는 틀입니다. 도구 막대에서 고른 언어로 번역 제공자를 만듭니다.
  decorators: [
    (Story, context) => {
      const locale = (context.globals.locale ?? 'ko') as keyof typeof MESSAGES;
      return (
        <NextIntlClientProvider locale={locale} messages={MESSAGES[locale]} timeZone="Asia/Seoul">
          <QueryClientProvider client={queryClient}>
            <div lang={locale} style={{ fontFamily: "'Spectral', 'SnbBatang', AppleMyungjo, serif" }}>
              <Story />
            </div>
          </QueryClientProvider>
        </NextIntlClientProvider>
      );
    },
  ],
};

export default preview;
