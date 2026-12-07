// 'use client': 지금 주소를 읽는 훅(usePathname)은 브라우저에서 동작합니다.
'use client';

// ViewTransition: 감싼 요소가 나타나고·사라지고·자리를 옮길 때 브라우저의 View Transitions API로 움직임을 붙여 주는 React 컴포넌트입니다.
import { type ReactNode, ViewTransition } from 'react';
// 지금 주소(경로)를 읽는 Next.js 훅입니다.
import { usePathname } from 'next/navigation';

// 지원 언어와 기본 언어입니다.
import { routing } from '@/shared/i18n';

// 기본 언어(한국어)의 접두어입니다('/ko').
const DEFAULT_PREFIX = `/${routing.defaultLocale}`;

/**
 * 주소창에 보이는 경로로 바꿉니다. 정적 배포에서는 한국어 화면의 경로가 내부적으로 '/ko/…'로 읽히므로 접두어를 뗍니다.
 * 떼지 않으면 같은 화면인데 경로가 달라 보여, 화면 전환이 엉뚱한 때에 일어납니다.
 */
export function publicPathname(pathname: string): string {
  // '/ko' 자체는 첫 화면입니다.
  if (pathname === DEFAULT_PREFIX) return '/';
  // '/ko/…'면 접두어를 떼고, 아니면 그대로 둡니다.
  return pathname.startsWith(`${DEFAULT_PREFIX}/`) ? pathname.slice(DEFAULT_PREFIX.length) : pathname;
}

/**
 * 화면(page)을 감싸는 경계입니다. 주소가 바뀌면 떠나는 화면이 옅어지고 새 화면이 떠오릅니다(crossfade).
 *
 * 원리: `key`가 바뀌면 React는 "다른 요소"로 보고 옛 것을 지우고 새 것을 만듭니다. 그 일이 화면 이동(트랜지션) 안에서
 * 일어나면 `<ViewTransition>`이 옛 화면에는 exit, 새 화면에는 enter 움직임을 붙입니다. 움직임의 모양은 globals.css의
 * `::view-transition-old(.page-fade)`·`::view-transition-new(.page-fade)`에 있습니다.
 *
 * Suspense를 두지 않습니다. 자바스크립트 없이 열어도 화면이 보여야 하고, 경계 안에서 난 notFound()가 404로 응답해야 합니다.
 * View Transitions를 지원하지 않는 브라우저에서는 움직임 없이 바로 바뀝니다.
 */
export function RouteBoundary({ children, className }: { children: ReactNode; className?: string }) {
  // 주소창에 보이는 경로입니다. 검색 조건(?category=…)은 들어 있지 않아, 같은 화면 안의 거르기·쪽 이동은 전환하지 않습니다.
  const pathname = publicPathname(usePathname());
  return (
    // default="none": 이 경계와 상관없는 전환(부조가 날아가는 전환 등)에서는 따로 움직이지 않습니다.
    <ViewTransition key={pathname} enter="page-fade" exit="page-fade" default="none">
      {/* data-route는 E2E가 "지금 화면이 하나만 있는지" 확인하는 데 씁니다. */}
      <div data-route={pathname} className={className}>
        {children}
      </div>
    </ViewTransition>
  );
}
