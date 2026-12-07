// 저장소에 있는 글꼴 파일을 빌드 때 최적화해 같은 출처에서 내려 주는 도구입니다.
import localFont from 'next/font/local';
// Ant Design의 스타일을 서버 HTML에 함께 실어 주는 레지스트리입니다. 없으면 처음에 스타일 없는 화면이 잠깐 보입니다.
import { AntdRegistry } from '@ant-design/nextjs-registry';

// 어드민 공통 설정입니다.
import { SITE } from '@/shared/config';
// 관리 메뉴와 로그인 확인을 맡는 껍데기입니다.
import { AdminShell } from '@/widgets/admin-shell';

// TanStack Query·Ant Design 제공자입니다.
import { Providers } from '../query-client/providers';

// 타입만 가져옵니다.
import type { Metadata } from 'next';
import type { ReactNode } from 'react';

// 전역 스타일입니다.
import './global.css';

// 영문·숫자는 Lexend Deca(Fontsource 판 라틴 가변 글꼴, SIL OFL 1.1), 한글은 펴진고딕(눈누, OFL, KS X 1001 서브셋)을 저장소에 두고 씁니다.
// 서브셋에 없는 한글과 그 밖의 글자는 테마의 대체 글꼴(기기 글꼴)로 그립니다.
const lexend = localFont({
  src: '../fonts/lexend-deca-latin-wght-normal.woff2',
  // 가변 글꼴이라 한 파일이 굵기 100~900을 모두 담습니다.
  weight: '100 900',
  style: 'normal',
  // CSS 변수 이름입니다. 테마(theme.ts)의 fontFamily가 이 변수를 씁니다.
  variable: '--font-lexend',
  display: 'swap',
  // 대체 글꼴(Arial)의 크기를 맞춰, 글꼴이 바뀔 때 글자가 밀리지 않게 합니다.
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
  // unicode-range: 한글 범위의 글자에만 이 글꼴을 쓰게 합니다. 영문만 있는 화면에서는 이 파일을 받지 않습니다.
  declarations: [{ prop: 'unicode-range', value: 'U+1100-11FF,U+3130-318F,U+A960-A97F,U+AC00-D7A3,U+D7B0-D7FF' }],
});

// 모든 화면의 기본 메타데이터입니다.
export const metadata: Metadata = {
  title: { default: SITE.name, template: `%s · ${SITE.name}` },
  // 관리 화면은 검색 엔진에 드러내지 않습니다.
  robots: { index: false, follow: false },
  // 메타데이터 주소에는 basePath가 붙지 않아 /admin을 직접 적습니다.
  icons: { icon: { url: '/admin/favicon.svg', type: 'image/svg+xml' } },
};

/**
 * 어드민의 루트 레이아웃입니다. 글꼴 변수 → Ant Design 스타일 → 제공자 → 관리 껍데기 순서로 감쌉니다.
 */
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
