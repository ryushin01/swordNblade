// 타입만 필요하므로 `import type`으로 가져옵니다. 빌드하면 이 줄은 사라집니다.
import type { AppLocale } from './routing';

/**
 * 언어마다 다른 주소를 검색 엔진에 알립니다(hreflang). path는 언어 경로를 뺀 주소입니다(예: '/compare', 첫 화면은 '').
 * RSS 자동 발견(`<link rel="alternate" type="application/rss+xml">`)도 함께 내보냅니다.
 * Next.js의 `metadata.alternates`에 그대로 넣는 모양으로 돌려줍니다.
 */
export function languageAlternates(path: string, locale: AppLocale) {
  // 한국어 주소입니다. 첫 화면은 빈 문자열로 오므로 '/'로 바꿉니다.
  const ko = path === '' ? '/' : path;
  // 영어 주소는 앞에 /en을 붙입니다(첫 화면이면 '/en').
  const en = `/en${path}`;
  return {
    // canonical: "이 화면의 대표 주소"입니다. 지금 언어의 주소를 가리킵니다.
    canonical: locale === 'en' ? en : ko,
    // languages: 언어별 주소 표입니다. x-default는 언어를 모를 때 보여 줄 주소(한국어)입니다.
    languages: { ko, en, 'x-default': ko },
    // types: RSS 리더가 피드를 자동으로 찾도록 언어에 맞는 피드 주소를 알립니다.
    types: { 'application/rss+xml': locale === 'en' ? '/en/feed.xml' : '/feed.xml' },
  };
}
