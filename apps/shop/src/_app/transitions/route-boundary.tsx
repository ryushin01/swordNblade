'use client';

import { usePathname } from 'next/navigation';

import { routing } from '@/shared/i18n';

import type { ReactNode } from 'react';

const DEFAULT_PREFIX = `/${routing.defaultLocale}`;

/**
 * 한국어는 주소에 언어 접두어(/ko)를 붙이지 않습니다. Next 서버 모드는 미들웨어가 /ko를 떼지만, 정적 내보내기(STATIC_EXPORT=1)는
 * 빌드가 만든 /ko 파일을 루트로 옮겨 낼 뿐이라 페이지를 처음 열면 usePathname이 '/ko…'를 줍니다. 화면 전환 규칙은 접두어 없는
 * 주소('/', '/swords/*')로 적혀 있으므로 같은 모양으로 맞춥니다. 영어(/en…)는 실제 주소 그대로입니다.
 */
export function publicPathname(pathname: string): string {
  if (pathname === DEFAULT_PREFIX) return '/';
  return pathname.startsWith(`${DEFAULT_PREFIX}/`) ? pathname.slice(DEFAULT_PREFIX.length) : pathname;
}

/**
 * 화면 전환(SSGOI)의 라우트 경계. 주소가 바뀌면 이 요소가 새로 만들어지고, SSGOI가 떠나는 요소와 들어오는 요소를 함께 움직입니다.
 *
 * `@ssgoi/react/nextjs`의 SsgoiRouteBoundary는 안에 Suspense를 두는데, 그러면 비동기로 그리는 화면(도검 상세 등)이
 * 스트리밍으로 나뉘어 자바스크립트 없이는 내용이 숨은 채로 남습니다. 이 앱은 cacheComponents를 쓰지 않아
 * usePathname이 멈추지 않으므로, 문서의 수동 경계(manual boundary)처럼 Suspense 없이 직접 둡니다.
 * Suspense가 없으니 없는 주소에서 notFound()가 나도 404 응답이 그대로이고, 404 화면도 이 경계 안에 둡니다.
 */
export function RouteBoundary({ children, className }: { children: ReactNode; className?: string }) {
  const pathname = publicPathname(usePathname());
  return (
    <div key={pathname} data-ssgoi-transition={pathname} className={className}>
      {children}
    </div>
  );
}
