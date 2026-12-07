// next/font/local: 저장소에 있는 글꼴 파일을 빌드 때 최적화해 같은 출처에서 내려 줍니다. Google Fonts 같은 바깥 요청이 없습니다.
import localFont from 'next/font/local';
// notFound(): 부르면 404 화면으로 넘어갑니다.
import { notFound } from 'next/navigation';
// hasLocale: 지원 언어인지 검사, NextIntlClientProvider: 클라이언트 컴포넌트에 번역을 내려 주는 제공자입니다.
import { hasLocale, NextIntlClientProvider } from 'next-intl';
// 서버 컴포넌트에서 번역을 읽고, 이번 렌더의 언어를 정하는 함수입니다.
import { getTranslations, setRequestLocale } from 'next-intl/server';

// 사이트 공통 설정입니다.
import { SITE } from '@/shared/config';
// 언어별 주소 메타데이터와 지원 언어 목록입니다.
import { languageAlternates, routing } from '@/shared/i18n';
// 토스트 알림이 뜨는 자리입니다.
import { Toaster } from '@/shared/ui';
// 바닥글과 머리글 위젯입니다.
import { SiteFooter } from '@/widgets/site-footer';
import { SiteHeader } from '@/widgets/site-header';

// TanStack Query 제공자입니다.
import { Providers } from '../query-client/providers';
// 화면 전환(SSGOI) 제공자와 라우트 경계입니다.
import { PageTransitions } from '../transitions/page-transitions';
import { RouteBoundary } from '../transitions/route-boundary';

// Next.js의 메타데이터·뷰포트 타입입니다.
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';

// 전역 스타일(Tailwind·색 토큰)입니다. 루트 레이아웃에서 한 번만 불러옵니다.
import '../styles/globals.css';

// 영문·숫자는 Spectral SC(Fontsource 판 라틴 글자 묶음, SIL OFL 1.1, 저장소 파일)입니다.
// 한글은 운영체제 산세리프(globals.css의 --font-sans)로 이어집니다.
const spectralSc = localFont({
  // 굵기별 글꼴 파일입니다.
  src: [
    { path: '../fonts/spectral-sc-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: '../fonts/spectral-sc-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { path: '../fonts/spectral-sc-latin-700-normal.woff2', weight: '700', style: 'normal' },
  ],
  // CSS 변수 이름입니다. <html>에 붙인 클래스가 이 변수를 정의하고, globals.css가 가져다 씁니다.
  variable: '--font-spectral-sc',
  // swap: 글꼴을 받는 동안 대체 글꼴로 먼저 글자를 보여 줍니다(빈 화면 방지).
  display: 'swap',
  // 대체 글꼴의 크기를 실제 글꼴에 맞춰 조정해, 글꼴이 바뀔 때 글자가 밀리는 것(CLS)을 줄입니다.
  adjustFontFallback: 'Times New Roman',
});

// 2.0.0부터 화면 한글 글꼴은 운영체제 산세리프라 Spectral·Pirata One·붓글씨·SnbBatang은 받지 않습니다.
// 1.16.2에서 쓰지 않던 SnbBatang 선언(@font-face, gzip 약 3.5 kB)과 나머지 글자 조각 CSS 붙이기(RestFonts)도 화면에서 뺐습니다.
// 글꼴 파일(src/_app/fonts, styles/fonts)은 Storybook 미리보기와 다시 쓸 일을 위해 남겨 두었습니다(pnpm --filter @snb/shop fonts).
// Next.js 15부터 params는 Promise로 옵니다. await로 풀어 씁니다.
type LayoutParams = Promise<{ locale: string }>;

/**
 * 빌드할 때 미리 만들 언어 목록을 알려 줍니다. ko와 en 두 벌의 정적 HTML이 만들어집니다.
 */
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

/**
 * 모든 화면의 기본 메타데이터(<title>·설명·공유 미리보기)를 만듭니다. 각 화면은 여기에 자기 값을 덮어씁니다.
 */
export async function generateMetadata({ params }: { params: LayoutParams }): Promise<Metadata> {
  // 주소의 언어를 꺼냅니다.
  const { locale } = await params;
  // 지원하지 않는 언어면 메타데이터 없이 둡니다(곧 404가 됩니다).
  if (!hasLocale(routing.locales, locale)) return {};
  // 서버에서 'Meta' 묶음의 번역을 읽습니다.
  const t = await getTranslations({ locale, namespace: 'Meta' });
  return {
    // 언어별 대체 주소(hreflang)와 canonical을 절대 주소로 내보냅니다. 하위 페이지에도 적용됩니다.
    metadataBase: new URL(SITE.url),
    // 아이콘이 없으면 브라우저가 /favicon.ico를 찾다가 404를 냅니다.
    icons: { icon: { url: '/favicon.svg', type: 'image/svg+xml' } },
    // 화면이 제목을 주면 '제목 · 사이트 이름' 모양이 되고(%s 자리에 들어감), 주지 않으면 default를 씁니다.
    title: { default: t('defaultTitle'), template: `%s · ${t('siteName')}` },
    description: t('description'),
    // 첫 화면의 언어별 주소입니다.
    alternates: languageAlternates('', locale),
    // 카카오톡·X 등에 공유할 때 보이는 미리보기(Open Graph)입니다.
    openGraph: {
      type: 'website',
      siteName: t('siteName'),
      title: t('defaultTitle'),
      description: t('description'),
      locale: locale === 'en' ? 'en_US' : 'ko_KR',
      images: [{ url: SITE.ogImage, width: 1200, height: 630, alt: t('defaultTitle') }],
    },
    // X(트위터)에서 큰 이미지 카드로 보이게 합니다.
    twitter: { card: 'summary_large_image' },
  };
}

// 모바일 브라우저의 주소창 색입니다.
export const viewport: Viewport = {
  themeColor: '#ffffff',
};

/**
 * 모든 화면을 감싸는 루트 레이아웃입니다. <html>·<body>, 머리글·바닥글, 제공자들을 여기서 한 번만 둡니다.
 * async 서버 컴포넌트라 번역을 서버에서 읽습니다.
 */
export async function RootLayout({ children, params }: { children: ReactNode; params: LayoutParams }) {
  // 주소의 언어를 꺼냅니다.
  const { locale } = await params;
  // 지원하지 않는 언어(/fr 등)면 404로 보냅니다.
  if (!hasLocale(routing.locales, locale)) notFound();
  // 정적으로 그릴 수 있게 이 요청의 언어를 알려 둡니다.
  setRequestLocale(locale);
  // 'Common' 묶음의 번역을 읽습니다.
  const t = await getTranslations('Common');

  return (
    // lang으로 문서 언어를 알리고, 글꼴 CSS 변수를 정의하는 클래스를 붙입니다.
    <html lang={locale} className={spectralSc.variable}>
      <body>
        {/* 본문 바로가기 링크입니다. 평소엔 숨겨져 있다가(sr-only) Tab으로 초점이 오면 화면 왼쪽 위에 나타납니다. */}
        {/* 키보드 사용자가 머리글의 링크들을 건너뛰고 본문으로 바로 갈 수 있게 합니다(KWCAG 6.4.1). */}
        <a
          href="#main"
          className="sr-only z-50 bg-ink px-4 py-3 text-wall focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          {t('skipToContent')}
        </a>
        {/* 제공자를 겹쳐 둡니다: 번역 → 서버 데이터(Query) → 화면 전환. 안쪽 컴포넌트는 바깥 제공자의 값을 모두 쓸 수 있습니다. */}
        <NextIntlClientProvider>
          <Providers>
            <PageTransitions>
              <SiteHeader />
              {/* 화면 전환: 떠나는 화면은 main을 기준으로 겹쳐 놓입니다(relative·z-0). overflow-x는 hidden이 아니라 clip이어야 */}
              {/* 스크롤 복원이 맞습니다. 404 화면도 경계 안에 있어야 다른 화면에서 넘어올 때 떠나는 화면이 지워집니다. */}
              {/* tabIndex={-1}은 본문 바로가기 링크가 이 요소로 초점을 옮길 수 있게 합니다. */}
              <main id="main" tabIndex={-1} className="relative z-0 min-h-dvh overflow-x-clip outline-none">
                {/* children이 각 화면(page)입니다. 주소가 바뀌면 이 경계 안쪽만 바뀝니다. */}
                <RouteBoundary className="min-h-dvh bg-wall">{children}</RouteBoundary>
              </main>
              <SiteFooter />
              {/* 토스트 알림은 화면 아래 가운데에 뜹니다. */}
              <Toaster position="bottom-center" />
            </PageTransitions>
          </Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
