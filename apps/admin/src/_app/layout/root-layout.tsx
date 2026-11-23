import localFont from 'next/font/local';
import { AntdRegistry } from '@ant-design/nextjs-registry';

import { SITE } from '@/shared/config';
import { AdminShell } from '@/widgets/admin-shell';

import { Providers } from '../query-client/providers';

import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import './global.css';

// 레퍼런스(bencho.dev)와 같은 글꼴: 본문 Inter, 제목 Plus Jakarta Sans. Fontsource 판 라틴 글자 묶음(SIL OFL 1.1)을 저장소에 두고 씁니다.
// 두 글꼴 모두 한글이 없어 한글은 테마의 대체 글꼴(기기 글꼴)로 그립니다.
const inter = localFont({
  src: [
    { path: '../fonts/inter-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: '../fonts/inter-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { path: '../fonts/inter-latin-600-normal.woff2', weight: '600', style: 'normal' },
  ],
  variable: '--font-inter',
  display: 'swap',
  adjustFontFallback: 'Arial',
});
// 제목·통계 숫자에만 쓰는 굵기 600 하나
const jakarta = localFont({
  src: '../fonts/plus-jakarta-sans-latin-600-normal.woff2',
  weight: '600',
  style: 'normal',
  variable: '--font-jakarta',
  display: 'swap',
  adjustFontFallback: 'Arial',
});

export const metadata: Metadata = {
  title: { default: SITE.name, template: `%s · ${SITE.name}` },
  robots: { index: false, follow: false },
  // 메타데이터 주소에는 basePath가 붙지 않아 /admin을 직접 적습니다.
  icons: { icon: { url: '/admin/favicon.svg', type: 'image/svg+xml' } },
};

export function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko" className={`${inter.variable} ${jakarta.variable}`}>
      <body>
        <AntdRegistry>
          <Providers>
            <AdminShell>{children}</AdminShell>
          </Providers>
        </AntdRegistry>
      </body>
    </html>
  );
}
