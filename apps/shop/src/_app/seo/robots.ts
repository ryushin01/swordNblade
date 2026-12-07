// 사이트 주소입니다.
import { SITE } from '@/shared/config';

// Next.js 메타데이터 라우트의 타입입니다.
import type { MetadataRoute } from 'next';

/**
 * robots.txt 내용을 만듭니다. 모든 검색 로봇에게 전체를 허용하고 사이트맵 위치를 알립니다.
 * 찾지 않게 할 화면은 각 페이지의 noindex로 막습니다(robots로 막으면 로봇이 페이지를 읽지 못해 noindex도 읽지 못합니다).
 */
export function buildRobots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', allow: '/' }, sitemap: `${SITE.url}/sitemap.xml` };
}
