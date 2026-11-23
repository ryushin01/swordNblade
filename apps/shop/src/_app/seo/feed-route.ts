import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { SEED_SWORDS } from '@snb/mocks';
import { seedAddedIn } from '@snb/mocks/seed-bundle';

import { type ChangelogRelease, parseChangelog } from './changelog';
import { buildFeedXml, type FeedLocale } from './feed';

/** 빌드할 때 저장소 맨 위의 CHANGELOG.md를 찾아 읽습니다(앱 폴더에서 위로 올라가며 찾음). 없으면 도검 소식만 냅니다. */
function readReleases(): ChangelogRelease[] {
  let dir = process.cwd();
  for (let depth = 0; depth < 5; depth += 1) {
    const file = join(dir, 'CHANGELOG.md');
    if (existsSync(file)) return parseChangelog(readFileSync(file, 'utf8'));
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return [];
}

/** 빌드 때 한 번 만들어 정적으로 내보내는 RSS 라우트 핸들러 */
export function createFeedHandler(locale: FeedLocale) {
  return function GET(): Response {
    const xml = buildFeedXml({ locale, releases: readReleases(), swords: SEED_SWORDS, addedIn: seedAddedIn });
    return new Response(xml, {
      headers: {
        'Content-Type': 'application/rss+xml; charset=utf-8',
        'Cache-Control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400',
      },
    });
  };
}
