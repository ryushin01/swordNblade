import type { AppLocale } from './routing';

/**
 * 언어마다 다른 주소를 검색 엔진에 알립니다(hreflang). path는 언어 경로를 뺀 주소입니다.
 * RSS 자동 발견(`<link rel="alternate" type="application/rss+xml">`)도 함께 내보냅니다.
 */
export function languageAlternates(path: string, locale: AppLocale) {
  const ko = path === '' ? '/' : path;
  const en = `/en${path}`;
  return {
    canonical: locale === 'en' ? en : ko,
    languages: { ko, en, 'x-default': ko },
    types: { 'application/rss+xml': locale === 'en' ? '/en/feed.xml' : '/feed.xml' },
  };
}
