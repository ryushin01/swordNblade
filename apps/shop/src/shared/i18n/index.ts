// shared/i18n(다국어)의 공개 API입니다.

// languageAlternates: 한국어·영어 주소 쌍을 검색 엔진에 알리는 메타데이터를 만듭니다.
export { languageAlternates } from './metadata';
// 언어 경로(/en)를 알아서 붙여 주는 이동 도구들입니다. 쇼핑몰 안 이동은 next/link 대신 이것을 씁니다.
export { getPathname, Link, usePathname, useRouter } from './navigation';
// AppLocale: 'ko' | 'en' 타입, routing: 지원 언어와 주소 규칙입니다.
export { type AppLocale, routing } from './routing';
