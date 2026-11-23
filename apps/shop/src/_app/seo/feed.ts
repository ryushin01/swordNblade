import { SITE } from '@/shared/config';

import type { ChangelogRelease } from './changelog';

export type FeedLocale = 'ko' | 'en';

export interface FeedSword {
  id: string;
  slug: string;
  name: string;
  nameEn: string;
}

export interface FeedInput {
  locale: FeedLocale;
  /** 최신 버전이 위인 릴리스 목록 */
  releases: ChangelogRelease[];
  swords: FeedSword[];
  /** 도검이 처음 들어온 시드 버전 */
  addedIn: (id: string) => number;
}

interface FeedItem {
  guid: string;
  title: string;
  link: string;
  description: string;
  time: number;
}

const REPO_URL = 'https://github.com/ryushin01/swordNblade';
const MAX_ITEMS = 30;
const NAMES_PER_ITEM = 12;
/** 처음 판매 목록에 있던 도검의 시드 버전. 새 소식으로 알리지 않습니다. */
const LAUNCH_SEED_VERSION = 1;

const COPY = {
  ko: {
    title: `${SITE.nameKo} 새 소식`,
    description: '새로 들어온 도검과 버전별로 바뀐 점',
    release: (version: string) => `v${version}`,
    added: (count: number, first: string) => `도검 ${count}점 추가 — ${first}${count > 1 ? ' 외' : ''}`,
    addedBody: (names: string[], rest: number) =>
      `새로 들어온 도검: ${names.join(', ')}${rest > 0 ? ` 외 ${rest}점` : ''}`,
    releaseFallback: '바뀐 점은 GitHub 릴리스에서 볼 수 있습니다.',
  },
  en: {
    title: `${SITE.name} News`,
    description: 'Newly added swords and release notes',
    release: (version: string) => `Release v${version}`,
    added: (count: number, first: string) =>
      `${count} new sword${count > 1 ? 's' : ''} — ${first}${count > 1 ? ' and more' : ''}`,
    addedBody: (names: string[], rest: number) =>
      `New swords: ${names.join(', ')}${rest > 0 ? `, and ${rest} more` : ''}`,
    releaseFallback: 'Release notes are on GitHub.',
  },
} as const;

const escapeXml = (text: string) =>
  text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

/** 날짜(YYYY-MM-DD)를 한국 시간 정오로 읽어 하루가 어긋나지 않게 합니다. */
const dateToTime = (date: string) => Date.parse(`${date}T12:00:00+09:00`);

function releaseItems(input: FeedInput): FeedItem[] {
  const copy = COPY[input.locale];
  return input.releases
    .filter((release) => Number(release.version.split('.')[0]) >= 1)
    .map((release) => ({
      guid: `snb-release-${release.version}`,
      title:
        input.locale === 'ko' && release.summary
          ? `${copy.release(release.version)} — ${release.summary}`
          : copy.release(release.version),
      link: `${REPO_URL}/releases/tag/v${release.version}`,
      description: input.locale === 'ko' && release.summary ? release.summary : copy.releaseFallback,
      time: dateToTime(release.date),
    }));
}

/** 시드 버전이 처음 적힌 릴리스(가장 오래된 것)의 날짜. 없으면 가장 오래된 릴리스 날짜 */
function seedVersionTimes(releases: ChangelogRelease[]): Map<number, number> {
  const times = new Map<number, number>();
  for (const release of [...releases].reverse()) {
    for (const seedVersion of release.seedVersions) {
      if (!times.has(seedVersion)) times.set(seedVersion, dateToTime(release.date));
    }
  }
  return times;
}

function swordItems(input: FeedInput): FeedItem[] {
  const copy = COPY[input.locale];
  const times = seedVersionTimes(input.releases);
  const fallbackTime =
    input.releases.length > 0 ? dateToTime(input.releases[input.releases.length - 1]?.date ?? '') : 0;
  const groups = new Map<number, FeedSword[]>();
  for (const sword of input.swords) {
    const version = input.addedIn(sword.id);
    if (version <= LAUNCH_SEED_VERSION) continue;
    groups.set(version, [...(groups.get(version) ?? []), sword]);
  }
  const prefix = input.locale === 'en' ? '/en' : '';
  return [...groups.entries()].map(([version, swords]) => {
    const names = swords.map((sword) => (input.locale === 'en' ? sword.nameEn : sword.name));
    const first = swords[0];
    return {
      guid: `snb-swords-seed-${version}`,
      title: copy.added(swords.length, names[0] ?? ''),
      link: `${SITE.url}${prefix}/swords/${first?.slug ?? ''}`,
      description: copy.addedBody(names.slice(0, NAMES_PER_ITEM), Math.max(0, names.length - NAMES_PER_ITEM)),
      time: times.get(version) ?? fallbackTime,
    };
  });
}

/** 도검 추가 소식과 버전별로 바뀐 점을 RSS 2.0으로 만듭니다. */
export function buildFeedXml(input: FeedInput): string {
  const copy = COPY[input.locale];
  const items = [...releaseItems(input), ...swordItems(input)].sort((a, b) => b.time - a.time).slice(0, MAX_ITEMS);
  const selfUrl = `${SITE.url}${input.locale === 'en' ? '/en' : ''}/feed.xml`;
  const last = items[0]?.time ?? 0;
  const body = items
    .map(
      (item) => `    <item>
      <title>${escapeXml(item.title)}</title>
      <link>${escapeXml(item.link)}</link>
      <guid isPermaLink="false">${escapeXml(item.guid)}</guid>
      <pubDate>${new Date(item.time).toUTCString()}</pubDate>
      <description>${escapeXml(item.description)}</description>
    </item>`,
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(copy.title)}</title>
    <link>${escapeXml(SITE.url)}</link>
    <description>${escapeXml(copy.description)}</description>
    <language>${input.locale}</language>
    <lastBuildDate>${new Date(last).toUTCString()}</lastBuildDate>
    <atom:link href="${escapeXml(selfUrl)}" rel="self" type="application/rss+xml" />
${body}
  </channel>
</rss>
`;
}
