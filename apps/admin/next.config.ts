// 어드민 앱의 Next.js 설정입니다. basePath '/admin' 아래에서 열리고, 쇼핑몰과 같은 보안 헤더를 씁니다.
import type { NextConfig } from 'next';

/**
 * 어드민은 쇼핑몰 주소의 /admin 아래에서 열립니다(Next.js multi-zones).
 * 쇼핑몰이 /admin 요청을 이 앱으로 넘기므로, 두 앱이 같은 출처(origin)를 써서
 * 브라우저에 저장한 Mock 데이터와 MSW 서비스 워커를 함께 씁니다.
 */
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
 * 정적 내보내기는 headers·redirects를 쓸 수 없어, 그 규칙은 scripts/build-static.mjs가 만드는 _headers·_redirects가 맡습니다.
 * 켜지 않으면 지금까지처럼 Next 서버(next start)로 빌드합니다.
 */
const STATIC_EXPORT = process.env.STATIC_EXPORT === '1';

const nextConfig: NextConfig = {
  ...(STATIC_EXPORT ? { output: 'export' as const, images: { unoptimized: true } } : {}),
  // next dev가 AGENTS.md에 영어 에이전트 안내 블록을 넣지 않게 합니다. 같은 내용은 AGENTS.md에 한국어로 적었습니다.
  agentRules: false,
  basePath: '/admin',
  transpilePackages: ['@snb/api', '@snb/domain', '@snb/mocks', '@snb/react-kit', '@snb/sword-art'],
  reactStrictMode: true,
  async headers() {
    // 어드민만 따로 열렸을 때 워커가 /admin(끝 슬래시 없음) 화면까지 맡을 수 있게 범위를 넓힙니다.
    return [
      { source: '/mockServiceWorker.js', headers: [{ key: 'Service-Worker-Allowed', value: '/admin' }] },
      { source: '/:path*', headers: SECURITY_HEADERS },
    ];
  },
  async redirects() {
    // 어드민 단독 주소로 들어오면 /admin으로 보냅니다.
    return [
      { source: '/', destination: '/admin', basePath: false, permanent: false },
      // public/storybook 폴더 주소(/admin/storybook)로 들어오면 Storybook 첫 화면으로 보냅니다(상대 경로 파일 때문).
      { source: '/storybook', destination: '/storybook/index.html', permanent: false },
    ];
  },
};

export default nextConfig;
