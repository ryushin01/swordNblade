// /sitemap.xml을 만드는 함수입니다.
export { buildSitemap as default } from '@/_app/seo/sitemap';

// 정적 내보내기(STATIC_EXPORT=1)가 읽도록 라우트 파일에 직접 적습니다.
export const dynamic = 'force-static';
