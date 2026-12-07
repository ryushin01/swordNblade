/**
 * 정적 배포에서 "미리 알 수 없는 번호"(주문번호, 어드민에서 만든 상품 번호) 자리에 대신 만들어 두는 화면의 번호입니다.
 * 호스팅의 재작성 규칙이 모든 번호를 이 화면(…/_)으로 보내고, 화면이 주소에서 실제 번호를 읽습니다(useRouteId).
 * 서버 코드(generateStaticParams)도 이 값을 쓰므로 'use client'가 없는 파일에 따로 둡니다.
 */
export const ROUTE_ID_PLACEHOLDER = '_';
