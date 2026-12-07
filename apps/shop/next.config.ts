// next-intl 플러그인입니다. 번역 설정 파일(request.ts)의 위치를 Next.js에 알려 줍니다.
import createNextIntlPlugin from 'next-intl/plugin';

import type { NextConfig } from 'next';

const withNextIntl = createNextIntlPlugin('./src/shared/i18n/request.ts');

/**
 * 어드민 앱 주소. /admin 요청을 이 주소로 넘겨 같은 출처에서 어드민을 엽니다(Next.js multi-zones).
 * 빌드할 때 정해지며, 로컬 E2E처럼 다른 어드민 서버를 쓸 때는 ADMIN_ORIGIN으로 바꿉니다.
 * 기본값은 옆에서 띄운 어드민(`pnpm --filter @snb/admin start`, 3001)이라 인터넷이 없어도 `/admin`이 열립니다.
 * 이 설정은 서버(Next) 모드에서만 쓰입니다. 운영(Cloudflare Pages 정적 배포)은 어드민 파일을 같은 사이트의 /admin 아래에 함께 올립니다.
 * Vercel 같은 서버 모드로 운영하려면 빌드할 때 ADMIN_ORIGIN에 어드민 배포 주소를 꼭 줍니다(docs/ci-deploy.md '되돌리는 방법').
 */
const ADMIN_ORIGIN = process.env.ADMIN_ORIGIN ?? 'http://localhost:3001';

/**
 * 보안 헤더(두 앱이 같은 값을 씁니다). Storybook(/storybook)이 같은 출처의 iframe으로 스토리를 그리므로 같은 출처의 프레임만 허용합니다.
 * CSP는 Next 인라인 스크립트를 막지 않는 지시어(프레임·base·폼 대상·object)만 둡니다.
 */
const SECURITY_HEADERS = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  {
    key: 'Content-Security-Policy',
    value: "frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none'",
  },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' },
];

/**
 * STATIC_EXPORT=1이면 Cloudflare Pages에 올릴 정적 파일(out/)로 내보냅니다(`pnpm build:static`).
 * 정적 내보내기는 headers·redirects·rewrites를 쓸 수 없어, 그 규칙은 public/_headers와 scripts/build-static.mjs가 만드는 _redirects가 맡습니다.
 * 켜지 않으면 지금까지처럼 Next 서버(Vercel·next start)로 빌드합니다.
 */
const STATIC_EXPORT = process.env.STATIC_EXPORT === '1';

// Next.js 설정 본체입니다.
const nextConfig: NextConfig = {
  // 정적 내보내기일 때만 output: 'export'를 넣습니다(조건부 속성 펼치기).
  ...(STATIC_EXPORT ? { output: 'export' as const, images: { unoptimized: true } } : {}),
  // next dev가 AGENTS.md에 영어 에이전트 안내 블록을 넣지 않게 합니다. 같은 내용은 AGENTS.md에 한국어로 적었습니다.
  agentRules: false,
  // 워크스페이스 패키지는 빌드하지 않은 TS 소스라, Next.js가 직접 변환하도록 알려 줍니다.
  transpilePackages: ['@snb/api', '@snb/domain', '@snb/mocks', '@snb/react-kit', '@snb/sword-art'],
  // 개발 중 잠재적 문제를 찾도록 컴포넌트를 두 번 그려 보는 엄격 모드입니다.
  reactStrictMode: true,
  async headers() {
    // /admin은 어드민 앱으로 넘기고 어드민이 같은 헤더를 붙이므로 뺍니다(겹치면 X-Frame-Options가 두 번 붙음).
    return [{ source: '/((?!admin).*)', headers: SECURITY_HEADERS }];
  },
  async redirects() {
    // public/storybook 폴더 주소로 들어오면 Storybook 첫 화면으로 보냅니다.
    // 재작성(rewrite)하면 주소가 /storybook으로 남아 Storybook의 상대 경로 파일을 못 찾으므로 주소를 바꿉니다.
    return [{ source: '/storybook', destination: '/storybook/index.html', permanent: false }];
  },
  // /admin으로 온 요청을 어드민 앱으로 넘깁니다(주소는 그대로, 응답만 어드민 앱이 만듦).
  async rewrites() {
    return [
      { source: '/admin', destination: `${ADMIN_ORIGIN}/admin` },
      { source: '/admin/:path*', destination: `${ADMIN_ORIGIN}/admin/:path*` },
    ];
  },
};

// next-intl 플러그인으로 설정을 감싸 내보냅니다.
export default withNextIntl(nextConfig);
