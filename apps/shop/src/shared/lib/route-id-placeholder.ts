/**
 * 정적 내보내기(STATIC_EXPORT=1)에서는 주소의 번호(주문번호 등)를 빌드할 때 미리 알 수 없습니다.
 * 그래서 자리표시 화면 하나(`/orders/_`)만 만들어 두고, 호스팅의 _redirects가 모든 번호 주소를 그 화면으로 보냅니다.
 * Next 서버로 빌드하면 쓰이지 않습니다.
 * 서버 컴포넌트도 읽어야 해서 'use client' 파일(route-id.ts)과 따로 둡니다.
 */
export const ROUTE_ID_PLACEHOLDER = '_';
