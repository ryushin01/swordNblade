import localFont from 'next/font/local';
import { AntdRegistry } from '@ant-design/nextjs-registry';

import { SITE } from '@/shared/config';
import { AdminShell } from '@/widgets/admin-shell';

import { Providers } from '../query-client/providers';

import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import './global.css';

// 영문·숫자는 Lexend Deca(Fontsource 판 라틴 가변 글꼴, SIL OFL 1.1)를 저장소에 두고 씁니다. 한글이 없어 한글은 테마의 대체 글꼴(기기 글꼴)로 그립니다.
const lexend = localFont({
  src: '../fonts/lexend-deca-latin-wght-normal.woff2',
  weight: '100 900',
  style: 'normal',
  variable: '--font-lexend',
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
    <html lang="ko" className={lexend.variable}>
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
