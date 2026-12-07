// defineRouting: 지원 언어와 "언어를 주소에 어떻게 드러낼지"를 한곳에 정의하는 next-intl 함수입니다.
import { defineRouting } from 'next-intl/routing';

/**
 * 한국어는 지금 주소(/) 그대로, 영어는 /en 아래에 둡니다.
 * 주소가 언어마다 달라 공유·검색에 쓸 수 있고, 어드민(/admin)과 Storybook은 언어 경로를 거치지 않습니다.
 */
export const routing = defineRouting({
  // 지원하는 언어 목록입니다.
  locales: ['ko', 'en'],
  // 주소에 언어가 없을 때 쓰는 기본 언어입니다.
  defaultLocale: 'ko',
  // 'as-needed': 기본 언어는 주소에 언어를 붙이지 않고(/cart), 다른 언어만 붙입니다(/en/cart).
  localePrefix: 'as-needed',
  // 브라우저 언어로 자동 이동하지 않고 사용자가 고른 주소를 따릅니다.
  localeDetection: false,
});

// 배열의 원소 타입을 꺼내는 문법입니다. 결과는 'ko' | 'en'이고, 언어를 더하면 타입도 함께 늘어납니다.
export type AppLocale = (typeof routing.locales)[number];
