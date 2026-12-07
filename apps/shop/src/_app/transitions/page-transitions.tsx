// 'use client': 브라우저의 동작 줄이기 설정을 읽으므로 클라이언트 컴포넌트입니다.
'use client';

// useSyncExternalStore: React 바깥의 값(브라우저 설정)을 읽고, 바뀌면 다시 그리게 하는 훅입니다.
import { type ReactNode, useSyncExternalStore } from 'react';
// 화면 전환 라이브러리(SSGOI)의 제공자입니다.
import { Ssgoi } from '@ssgoi/react';

// 동작 줄이기 여부에 따라 설정을 고르는 함수입니다.
import { selectConfig } from './config';

// "움직임을 줄여 달라"는 운영체제 설정을 묻는 미디어 쿼리입니다.
const QUERY = '(prefers-reduced-motion: reduce)';

/**
 * 설정이 바뀌면 React에 알리는 구독 함수입니다.
 */
function subscribe(onChange: () => void) {
  // 미디어 쿼리 객체를 만듭니다.
  const media = window.matchMedia(QUERY);
  // 사용자가 설정을 바꾸면 onChange를 부릅니다.
  media.addEventListener('change', onChange);
  // 해제 함수를 돌려줍니다.
  return () => media.removeEventListener('change', onChange);
}

/**
 * 동작 줄이기 설정을 읽는 훅입니다. 서버에서는 false로 두고 hydrate 뒤 실제 값을 읽습니다.
 * useEffect + useState로도 만들 수 있지만, 이 훅은 서버 값·브라우저 값·구독을 한 번에 다뤄 어긋남이 없습니다.
 */
const usePrefersReducedMotion = () =>
  useSyncExternalStore(
    subscribe,
    // 브라우저에서 읽는 값입니다.
    () => window.matchMedia(QUERY).matches,
    // 서버에서 쓰는 값입니다(서버는 사용자의 설정을 모릅니다).
    () => false,
  );

/**
 * 화면 전환(SSGOI) 제공자입니다. 라우트 경계(RouteBoundary)는 루트 레이아웃의 main 안에 둡니다.
 */
export function PageTransitions({ children }: { children: ReactNode }) {
  // 지금 동작 줄이기가 켜져 있는지입니다.
  const reduced = usePrefersReducedMotion();
  // 설정을 골라 넘깁니다. 미리 만든 객체라 다시 그려도 엔진이 새로 만들어지지 않습니다.
  return <Ssgoi config={selectConfig(reduced)}>{children}</Ssgoi>;
}
