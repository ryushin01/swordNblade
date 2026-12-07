// 'use client': 오류 경계는 클라이언트 컴포넌트여야 합니다(Next.js 규칙).
'use client';

// 그린 뒤 실행하는 훅입니다. 오류를 모니터링으로 보내는 데 씁니다.
import { useEffect } from 'react';
// 지금 주소를 읽는 Next.js 훅입니다. 번역 제공자가 없는 화면이라 next-intl 대신 이것을 씁니다.
import { usePathname } from 'next/navigation';

// 오류를 모니터링(Sentry)으로 보내는 함수입니다.
import { reportError } from '../monitoring';
// 오류 화면이 받는 props 타입입니다.
import { type ErrorScreenProps } from './route-error';

// 루트 레이아웃이 그려지지 못했으므로 전역 스타일도 여기서 직접 불러옵니다.
import '../styles/globals.css';

/**
 * 루트 레이아웃까지 그리지 못했을 때의 화면(app/global-error.tsx)에 쓰는 문구입니다.
 * 레이아웃과 번역 제공자가 없으므로 문서를 직접 만들고, 주소로 언어를 고릅니다.
 * 글은 messages의 Error·Common과 같습니다(번역 파일 전체를 모든 화면에 싣지 않으려고 여기에 둡니다).
 */
const TEXT = {
  ko: {
    eyebrow: '오류',
    title: '화면을 그리지 못했습니다',
    body: '잠시 문제가 생겼습니다. 다시 시도하거나 검의 회랑으로 돌아가 주세요.',
    retry: '다시 시도',
    home: '검의 회랑으로 돌아가기',
  },
  en: {
    eyebrow: 'Error',
    title: 'Something went wrong',
    body: 'This page ran into a problem. Try again, or go back to the Hall of Blades.',
    retry: 'Try again',
    home: 'Back to the Hall of Blades',
  },
} as const;

/**
 * 앱 전체가 그려지지 못했을 때의 마지막 안전망입니다. <html>과 <body>까지 직접 그립니다.
 */
export function GlobalError({ error, retry }: ErrorScreenProps) {
  // 지금 주소입니다. 값이 없을 수 있어 빈 문자열로 바꿉니다.
  const pathname = usePathname() ?? '';
  // 주소가 /en 또는 /en/…이면 영어, 아니면 한국어입니다.
  const locale = pathname === '/en' || pathname.startsWith('/en/') ? 'en' : 'ko';
  // 그 언어의 문구 묶음입니다.
  const text = TEXT[locale];

  // 오류가 생기면(바뀌면) 모니터링으로 보냅니다. 렌더 중이 아니라 그린 뒤에 보내야 합니다.
  useEffect(() => {
    reportError(error);
  }, [error]);

  return (
    // 화면 낭독기가 올바른 언어로 읽도록 lang을 붙입니다.
    <html lang={locale}>
      <body>
        {/* React 19는 <title>을 어디에 적어도 <head>로 옮겨 줍니다. */}
        <title>{`${text.title} · Sword & Blade`}</title>
        {/* 화면 가운데에 안내를 둡니다. min-h-dvh는 화면 높이를 꽉 채웁니다. */}
        <main className="grid min-h-dvh content-center justify-items-center gap-4 px-4 text-center">
          <p className="small-caps text-sm text-accent">{text.eyebrow}</p>
          <h1 className="text-carved text-3xl">{text.title}</h1>
          <p className="max-w-md text-ink-muted">{text.body}</p>
          <p className="flex flex-wrap items-center justify-center gap-4">
            {/* 다시 시도 버튼입니다. retry는 Next.js가 주는 "이 화면을 다시 그려 보기" 함수입니다. */}
            <button
              type="button"
              onClick={() => retry()}
              className="min-h-11 rounded-sm border border-input bg-wall-raised px-4 text-sm hover:bg-wall"
            >
              {text.retry}
            </button>
            {/* 앱의 이동 기능까지 망가졌을 수 있어 문서를 새로 받는 일반 링크(<a>)를 씁니다. */}
            <a
              href={locale === 'en' ? '/en' : '/'}
              className="inline-flex min-h-11 items-center underline underline-offset-4"
            >
              {text.home}
            </a>
          </p>
        </main>
      </body>
    </html>
  );
}
