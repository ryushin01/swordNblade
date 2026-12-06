import localFont from 'next/font/local';
import { AntdRegistry } from '@ant-design/nextjs-registry';

import { SITE } from '@/shared/config';
import { AdminShell } from '@/widgets/admin-shell';

import { Providers } from '../query-client/providers';

import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import './global.css';

// 영문·숫자는 Lexend Deca(Fontsource 판 라틴 가변 글꼴, SIL OFL 1.1), 한글은 펴진고딕(눈누, OFL, KS X 1001 서브셋)을 저장소에 두고 씁니다.
// 서브셋에 없는 한글과 그 밖의 글자는 테마의 대체 글꼴(기기 글꼴)로 그립니다.
const lexend = localFont({
  src: '../fonts/lexend-deca-latin-wght-normal.woff2',
  weight: '100 900',
  style: 'normal',
  variable: '--font-lexend',
  display: 'swap',
  adjustFontFallback: 'Arial',
});

const pyeojin = localFont({
  src: [
    { path: '../fonts/pyeojin-gothic-ks1001-400.woff2', weight: '400', style: 'normal' },
    { path: '../fonts/pyeojin-gothic-ks1001-700.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-pyeojin',
  display: 'swap',
  adjustFontFallback: false,
  declarations: [{ prop: 'unicode-range', value: 'U+1100-11FF,U+3130-318F,U+A960-A97F,U+AC00-D7A3,U+D7B0-D7FF' }],
});

export const metadata: Metadata = {
  title: { default: SITE.name, template: `%s · ${SITE.name}` },
  robots: { index: false, follow: false },
  // 메타데이터 주소에는 basePath가 붙지 않아 /admin을 직접 적습니다.
  icons: { icon: { url: '/admin/favicon.svg', type: 'image/svg+xml' } },
};

export function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko" className={`${lexend.variable} ${pyeojin.variable}`}>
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
