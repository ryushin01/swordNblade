// 시드 도검 목록입니다. 도검 상세 주소를 만드는 데 씁니다.
import { SEED_SWORDS } from '@snb/mocks';

import { TALES } from '@/entities/tale';
// 사이트 주소입니다.
import { SITE } from '@/shared/config';

// Next.js 메타데이터 라우트의 타입입니다.
import type { MetadataRoute } from 'next';

/**
 * sitemap.xml 내용을 만듭니다. 한국어·영어 주소를 모두 싣고, 각 주소에 짝이 되는 언어 주소를 알려 줍니다.
 */
export function buildSitemap(): MetadataRoute.Sitemap {
  // 검색에 드러낼 주소들입니다: 첫 화면, 비교, 연표, 대장간, 검 이야기, 도검 상세 전부.
  const paths = [
    '',
    '/compare',
    '/timeline',
    '/forge',
    '/tales',
    ...TALES.map((tale) => `/tales/${tale.slug}`),
    ...SEED_SWORDS.map((sword) => `/swords/${sword.slug}`),
  ];
  // 주소마다 한국어·영어 두 항목을 만듭니다. flatMap은 배열을 돌려주면 한 겹 펴서 이어 붙입니다.
  return paths.flatMap((path) => {
    // 한국어 주소입니다. 첫 화면('')은 '/'로 바꿉니다.
    const ko = `${SITE.url}${path || '/'}`;
    // 영어 주소입니다.
    const en = `${SITE.url}/en${path}`;
    // 두 항목이 함께 쓰는 "언어별 주소" 정보입니다.
    const alternates = { languages: { ko, en } };
    return [
      { url: ko, alternates },
      { url: en, alternates },
    ];
  });
}
