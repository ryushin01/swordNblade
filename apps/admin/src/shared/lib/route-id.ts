'use client';

import { useSyncExternalStore } from 'react';

import { ROUTE_ID_PLACEHOLDER } from './route-id-placeholder';

const subscribe = () => () => {};
const lastSegment = () => decodeURIComponent(window.location.pathname.split('/').filter(Boolean).at(-1) ?? '');

/**
 * 라우트가 준 번호가 자리표시이면 브라우저 주소의 마지막 마디를 번호로 씁니다.
 * 서버가 그린 HTML과 같게 hydrate하도록 처음 그릴 때(자리표시일 때만)는 빈 문자열을 돌려주니, 빈 문자열이면 번호를 아직 모르는 것입니다.
 */
export function useRouteId(id: string): string {
  const fromUrl = useSyncExternalStore(subscribe, lastSegment, () => '');
  return id === ROUTE_ID_PLACEHOLDER ? fromUrl : id;
}
