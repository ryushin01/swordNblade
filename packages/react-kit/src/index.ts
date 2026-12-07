// @snb/react-kit 패키지의 공개 API입니다. 쇼핑몰과 어드민이 함께 쓰는 작은 React 훅을 모았습니다.
// 화면(UI)이나 스타일은 없고, 두 앱에 한 벌씩 있던 같은 코드를 한곳에 둡니다.

// 정적 배포의 자리표시 번호입니다.
export { ROUTE_ID_PLACEHOLDER } from './route-id-placeholder';
// 분 단위의 '지금'입니다.
export { useMinuteNow } from './use-minute-now';
// 라우트 번호(자리표시면 주소에서 읽음)입니다.
export { useRouteId } from './use-route-id';
// 다른 탭의 저장소 변경을 듣습니다.
export { useStorageChange } from './use-storage-change';
// 중복 제출을 막는 잠금입니다.
export { type SubmitLock, useSubmitLock } from './use-submit-lock';
