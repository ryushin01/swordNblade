// shared/lib의 공개 API입니다: 로그인 토큰, 사진 줄이기, 주소의 번호 읽기, 분 단위 '지금'.
export { getAdminToken, setAdminToken, subscribeAdminToken } from './admin-session';
export { resizeImage } from './resize-image';
// 두 앱이 함께 쓰는 훅은 공용 패키지(@snb/react-kit)에 있습니다. 화면 코드가 지금처럼 '@/shared/lib'에서 가져가도록 다시 내보냅니다.
// 어드민은 로그인 뒤에만 그리는 화면이라 서버 시각 없이 브라우저 시계의 분 단위 '지금'을 씁니다.
export { useMinuteNow as useNow, useRouteId } from '@snb/react-kit';
export { ROUTE_ID_PLACEHOLDER } from '@snb/react-kit/route-id-placeholder';
