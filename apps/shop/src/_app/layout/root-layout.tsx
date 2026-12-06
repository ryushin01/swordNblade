import localFont from 'next/font/local';
import { notFound } from 'next/navigation';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import { SITE } from '@/shared/config';
import { languageAlternates, routing } from '@/shared/i18n';
import { Toaster } from '@/shared/ui';
import { SiteFooter } from '@/widgets/site-footer';
import { SiteHeader } from '@/widgets/site-header';

import { Providers } from '../query-client/providers';
import { PageTransitions } from '../transitions/page-transitions';
import { RouteBoundary } from '../transitions/route-boundary';

import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';

import '../styles/globals.css';

// 영문·숫자는 Spectral SC(Fontsource 판 라틴 글자 묶음, SIL OFL 1.1, 저장소 파일)입니다. 한글은 기존 그대로
// 운영체제 산세리프(globals.css의 --font-sans)로 이어집니다.
const spectralSc = localFont({
  src: [
    { path: '../fonts/spectral-sc-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: '../fonts/spectral-sc-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { path: '../fonts/spectral-sc-latin-700-normal.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-spectral-sc',
  display: 'swap',
  adjustFontFallback: 'Times New Roman',
});

// 2.0.0부터 화면 한글 글꼴은 운영체제 산세리프(globals.css의 --font-sans)라 Spectral·Pirata One·붓글씨·SnbBatang은 받지 않습니다.
// 1.16.2에서 쓰지 않던 SnbBatang 선언(@font-face, gzip 약 3.5 kB)과 나머지 글자 조각 CSS 붙이기(RestFonts)도 화면에서 뺐습니다.
// 글꼴 파일(src/_app/fonts, styles/fonts)은 Storybook 미리보기와 다시 쓸 일을 위해 남겨 두었습니다(pnpm --filter @snb/shop fonts).

type LayoutParams = Promise<{ locale: string }>;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: LayoutParams }): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: 'Meta' });
  return {
    // 언어별 대체 주소(hreflang)와 canonical을 절대 주소로 내보냅니다. 하위 페이지에도 적용됩니다.
    metadataBase: new URL(SITE.url),
    // 아이콘이 없으면 브라우저가 /favicon.ico를 찾다가 404를 냅니다.
    icons: { icon: { url: '/favicon.svg', type: 'image/svg+xml' } },
    title: { default: t('defaultTitle'), template: `%s · ${t('siteName')}` },
    description: t('description'),
    alternates: languageAlternates('', locale),
    openGraph: {
      type: 'website',
      siteName: t('siteName'),
      title: t('defaultTitle'),
      description: t('description'),
      locale: locale === 'en' ? 'en_US' : 'ko_KR',
      images: [{ url: SITE.ogImage, width: 1200, height: 630, alt: t('defaultTitle') }],
    },
    twitter: { card: 'summary_large_image' },
  };
}

export const viewport: Viewport = {
  themeColor: '#ffffff',
};

export async function RootLayout({ children, params }: { children: ReactNode; params: LayoutParams }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  // 정적으로 그릴 수 있게 이 요청의 언어를 알려 둡니다.
  setRequestLocale(locale);
  const t = await getTranslations('Common');

  return (
    <html lang={locale} className={spectralSc.variable}>
      <body>
        <a
          href="#main"
          className="sr-only z-50 bg-ink px-4 py-3 text-wall focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          {t('skipToContent')}
        </a>
        <NextIntlClientProvider>
          <Providers>
            <PageTransitions>
              <SiteHeader />
              {/* 화면 전환: 떠나는 화면은 main을 기준으로 겹쳐 놓입니다(relative·z-0). overflow-x는 hidden이 아니라 clip이어야
                  스크롤 복원이 맞습니다. 404 화면도 경계 안에 있어야 다른 화면에서 넘어올 때 떠나는 화면이 지워집니다. */}
              <main id="main" tabIndex={-1} className="relative z-0 min-h-dvh overflow-x-clip outline-none">
                <RouteBoundary className="min-h-dvh bg-wall">{children}</RouteBoundary>
              </main>
              <SiteFooter />
              <Toaster position="bottom-center" />
            </PageTransitions>
          </Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
