// shared/lib의 공개 API입니다. 여러 화면이 함께 쓰는 작은 도구만 내보냅니다.
// (useNow·useRemovalFocus처럼 'use client'가 붙은 훅은 서버 컴포넌트가 실수로 끌어오지 않게 파일 경로로 직접 가져옵니다.)
//
// firstParam: 주소의 반복된 값에서 첫 값만 꺼냅니다.
export { firstParam } from './first-param';
// useRouteId: 정적 배포에서 주소의 번호(주문번호 등)를 브라우저에서 읽는 훅입니다.
export { useRouteId } from '@snb/react-kit';
// ROUTE_ID_PLACEHOLDER: 정적 배포에서 번호 자리에 미리 넣어 두는 자리표시 글자입니다.
export { ROUTE_ID_PLACEHOLDER } from '@snb/react-kit/route-id-placeholder';
// safeNextPath: 로그인 뒤 돌아갈 주소가 우리 사이트 안쪽인지 검사합니다.
export { safeNextPath } from './safe-next';
// cn: Tailwind 클래스 이름을 조건에 따라 합치는 도우미입니다.
export { cn } from './utils';
