// 파일을 읽는 Node.js 기능입니다. 이 코드는 빌드할 때(서버 쪽)만 실행됩니다.
import { existsSync, readFileSync } from 'node:fs';
// 경로를 다루는 Node.js 기능입니다.
import { dirname, join } from 'node:path';

// 시드 도검 목록입니다(서버 쪽 코드라 번들 크기와 무관합니다).
import { SEED_SWORDS } from '@snb/mocks';
// 도검이 처음 들어온 시드 버전을 알려 주는 함수입니다.
import { seedAddedIn } from '@snb/mocks/seed-bundle';

// CHANGELOG 해석 함수입니다.
import { type ChangelogRelease, parseChangelog } from './changelog';
// RSS 문자열을 만드는 함수입니다.
import { buildFeedXml, type FeedLocale } from './feed';

/**
 * 빌드할 때 저장소 맨 위의 CHANGELOG.md를 찾아 읽습니다(앱 폴더에서 위로 올라가며 찾음). 없으면 도검 소식만 냅니다.
 */
function readReleases(): ChangelogRelease[] {
  // 빌드를 실행한 폴더(apps/shop)에서 시작합니다.
  let dir = process.cwd();
  // 최대 다섯 단계까지 위로 올라갑니다.
  for (let depth = 0; depth < 5; depth += 1) {
    const file = join(dir, 'CHANGELOG.md');
    // 찾으면 읽어서 해석합니다.
    if (existsSync(file)) return parseChangelog(readFileSync(file, 'utf8'));
    // 한 단계 위 폴더입니다. 더 올라갈 곳이 없으면(맨 위) 그만둡니다.
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return [];
}

/**
 * 빌드 때 한 번 만들어 정적으로 내보내는 RSS 라우트 핸들러를 만듭니다. 언어마다 하나씩 만듭니다(/feed.xml, /en/feed.xml).
 */
export function createFeedHandler(locale: FeedLocale) {
  return function GET(): Response {
    // 릴리스와 도검으로 RSS 문자열을 만듭니다.
    const xml = buildFeedXml({ locale, releases: readReleases(), swords: SEED_SWORDS, addedIn: seedAddedIn });
    return new Response(xml, {
      headers: {
        // RSS라는 것을 알리는 응답 형식입니다.
        'Content-Type': 'application/rss+xml; charset=utf-8',
        // CDN이 1시간 캐시하고, 그 뒤 하루 동안은 옛 응답을 주면서 뒤에서 새로 받게 합니다.
        'Cache-Control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400',
      },
    });
  };
}
