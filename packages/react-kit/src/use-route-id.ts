// 'use client': 브라우저 주소를 읽는 훅입니다.
'use client';

// useSyncExternalStore: React 바깥의 값(여기서는 브라우저 주소)을 서버 렌더와 어긋나지 않게 읽는 훅입니다.
import { useSyncExternalStore } from 'react';

// 자리표시 번호입니다.
import { ROUTE_ID_PLACEHOLDER } from './route-id-placeholder';

// 주소는 이 화면이 떠 있는 동안 바뀌지 않으므로 구독할 것이 없습니다. "아무것도 안 하는 해제 함수"를 돌려줍니다.
const subscribe = () => () => {};

// 주소의 마지막 마디를 읽습니다. 한글·공백은 주소에서 %XX로 바뀌어 있으므로 되돌립니다.
const lastSegment = () => decodeURIComponent(window.location.pathname.split('/').filter(Boolean).at(-1) ?? '');

/**
 * 라우트가 준 번호를 돌려줍니다. 자리표시 화면이면(정적 배포) 브라우저 주소의 마지막 마디를 번호로 읽습니다.
 * 서버가 그린 HTML과 첫 렌더에서는 빈 문자열이라, 화면은 "번호를 아직 모름"으로 그렸다가 주소를 읽은 뒤 채웁니다.
 */
export function useRouteId(id: string): string {
  // 세 번째 인자는 서버(와 hydrate 첫 렌더)에서 쓸 값입니다. 서버에는 window가 없습니다.
  const fromUrl = useSyncExternalStore(subscribe, lastSegment, () => '');
  return id === ROUTE_ID_PLACEHOLDER ? fromUrl : id;
}
