// 'use client': 브라우저 주소를 읽는 훅입니다.
'use client';

// React 바깥의 값(브라우저 주소)을 안전하게 읽는 훅입니다.
import { useSyncExternalStore } from 'react';

// 번호 자리의 자리표시 글자입니다.
import { ROUTE_ID_PLACEHOLDER } from './route-id-placeholder';

// 주소는 화면이 떠 있는 동안 바뀌지 않아 구독할 것이 없습니다(빈 구독).
const subscribe = () => () => {};
// 브라우저 주소의 마지막 마디를 읽어 부호화를 풉니다.
const lastSegment = () => decodeURIComponent(window.location.pathname.split('/').filter(Boolean).at(-1) ?? '');

/**
 * 라우트가 준 번호가 자리표시이면 브라우저 주소의 마지막 마디를 번호로 씁니다.
 * 서버가 그린 HTML과 같게 hydrate하도록 처음 그릴 때(자리표시일 때만)는 빈 문자열을 돌려주니, 빈 문자열이면 번호를 아직 모르는 것입니다.
 */
export function useRouteId(id: string): string {
  // (구독, 브라우저 값, 서버 값) 순서입니다.
  const fromUrl = useSyncExternalStore(subscribe, lastSegment, () => '');
  return id === ROUTE_ID_PLACEHOLDER ? fromUrl : id;
}
