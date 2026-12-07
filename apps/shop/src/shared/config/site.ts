/**
 * 사이트 전체에서 쓰는 고정 설정값입니다.
 * 문자열을 코드 곳곳에 직접 적으면 오타가 나도 모르고 지나가므로, 한곳에 모아 이름으로 꺼내 씁니다.
 */
export const SITE = {
  // 운영 주소입니다. hreflang·canonical 같은 메타데이터를 절대 주소로 만들 때 씁니다.
  // `??`는 왼쪽이 null·undefined일 때만 오른쪽을 쓰는 연산자라, 환경 변수(NEXT_PUBLIC_SITE_URL)가 없으면 기본 주소가 됩니다.
  url: process.env.NEXT_PUBLIC_SITE_URL ?? 'https://swordnblade-ryushin01.pages.dev',
  // 영어 사이트 이름입니다(제목·구조화 데이터).
  name: 'Sword & Blade',
  // 공유 미리보기(카카오톡·X 등)와 구조화 데이터에 쓰는 대표 이미지 경로입니다.
  ogImage: '/og.jpg',
  // 한국어 사이트 이름입니다.
  nameKo: '소드 앤 블레이드',
  // 검색 결과와 공유 미리보기에 나오는 한 줄 소개입니다.
  description: '동양 도검부터 신화 속 검까지, 석고 벽에 새긴 도검 쇼핑몰 (포트폴리오용 가상 쇼핑몰)',
  // Mock API 데이터를 저장하는 localStorage 키입니다. 어드민(/admin)과 같은 키를 써서 Mock 데이터를 함께 씁니다.
  mockStorageKey: 'snb-db-v1',
  // 장바구니를 저장하는 localStorage 키입니다. 끝의 v1은 저장 모양이 바뀌면 올리는 버전입니다.
  cartStorageKey: 'snb-cart-v1',
  // 찜 목록을 저장하는 키입니다.
  wishlistStorageKey: 'snb-wishlist-v1',
  // 최근 본 도검을 저장하는 키입니다.
  recentStorageKey: 'snb-recent-v1',
  // 로그인 세션 토큰을 두는 키입니다.
  sessionStorageKey: 'snb-session-v1',
  // 이 기기에서 연 주문의 주문 키(주문번호 → 키)를 두는 키입니다. 비회원이 주문 확인을 다시 열 때 씁니다.
  orderKeysStorageKey: 'snb-order-keys-v1',
  // `as const`를 붙이면 값이 "그냥 string"이 아니라 적힌 글자 그대로의 타입이 되고, 실수로 바꿀 수 없게 읽기 전용이 됩니다.
} as const;
