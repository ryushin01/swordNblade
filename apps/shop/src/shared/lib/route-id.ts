// 'use client': 이 파일의 코드는 브라우저에서도 실행된다는 표시입니다. 훅(use~)은 클라이언트 컴포넌트에서만 쓸 수 있습니다.
'use client';

// useSyncExternalStore: React 바깥의 값(여기서는 브라우저 주소)을 안전하게 읽는 훅입니다.
// 인자는 (구독 함수, 브라우저에서 읽는 함수, 서버에서 읽는 함수) 순서입니다.
import { useSyncExternalStore } from 'react';

// 번호 자리에 들어 있는 자리표시 글자입니다.
import { ROUTE_ID_PLACEHOLDER } from './route-id-placeholder';

// 주소는 이 화면이 떠 있는 동안 바뀌지 않으므로 구독할 것이 없습니다. "아무것도 안 하는 해제 함수"를 돌려주는 빈 구독입니다.
const subscribe = () => () => {};
// 브라우저 주소의 마지막 마디를 읽습니다. 예: '/orders/ord%201' → 'ord 1'.
// split('/')로 나누고, filter(Boolean)로 빈 조각을 버리고, at(-1)로 마지막을 꺼낸 뒤, 주소 부호화(%20 등)를 풉니다.
const lastSegment = () => decodeURIComponent(window.location.pathname.split('/').filter(Boolean).at(-1) ?? '');

/**
 * 라우트가 준 번호가 자리표시이면 브라우저 주소의 마지막 마디를 번호로 씁니다.
 * 서버가 그린 HTML과 같게 hydrate(서버 HTML에 동작을 붙이는 과정)하도록, 처음 그릴 때(자리표시일 때만)는 빈 문자열을 돌려줍니다.
 * 그래서 빈 문자열이면 "번호를 아직 모르는 상태"입니다.
 */
export function useRouteId(id: string): string {
  // 서버 렌더와 hydrate 중에는 세 번째 함수의 값('')을, 그 뒤에는 두 번째 함수의 값(실제 주소)을 줍니다.
  // useEffect + useState로 읽으면 한 번 더 그리고 깜빡이는데, 이 훅은 그 문제를 React가 대신 처리합니다.
  const fromUrl = useSyncExternalStore(subscribe, lastSegment, () => '');
  // 실제 번호를 받았으면 그대로, 자리표시면 주소에서 읽은 값을 씁니다.
  return id === ROUTE_ID_PLACEHOLDER ? fromUrl : id;
}
