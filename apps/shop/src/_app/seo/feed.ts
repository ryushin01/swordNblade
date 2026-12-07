// 사이트 주소와 이름입니다.
import { SITE } from '@/shared/config';

// CHANGELOG에서 뽑은 릴리스의 타입입니다.
import type { ChangelogRelease } from './changelog';

// 피드의 언어입니다.
export type FeedLocale = 'ko' | 'en';

// 피드에 필요한 도검 정보만 고른 모양입니다.
export interface FeedSword {
  id: string;
  slug: string;
  name: string;
  nameEn: string;
}

// 피드를 만드는 데 필요한 입력입니다. 파일을 읽는 일은 밖(feed-route.ts)에서 하고 여기서는 계산만 합니다.
export interface FeedInput {
  locale: FeedLocale;
  // 최신 버전이 위인 릴리스 목록입니다.
  releases: ChangelogRelease[];
  swords: FeedSword[];
  // 도검이 처음 들어온 시드 버전을 알려 주는 함수입니다.
  addedIn: (id: string) => number;
}

// 피드의 글 하나입니다.
interface FeedItem {
  // 글의 고유 이름입니다. RSS 리더가 "이미 읽은 글"을 구분하는 데 씁니다.
  guid: string;
  title: string;
  link: string;
  description: string;
  // 글의 시각(밀리초)입니다.
  time: number;
}

// 릴리스 링크에 쓰는 저장소 주소입니다.
const REPO_URL = 'https://github.com/ryushin01/swordNblade';
// 피드에 싣는 최대 글 수입니다.
const MAX_ITEMS = 30;
// 글 하나에 적는 도검 이름의 최대 수입니다.
const NAMES_PER_ITEM = 12;
/**
 * 처음 판매 목록에 있던 도검의 시드 버전입니다. 이 도검들은 새 소식으로 알리지 않습니다.
 */
const LAUNCH_SEED_VERSION = 1;

// 언어별 문구입니다. 숫자·이름이 들어가는 문구는 함수로 둡니다.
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

/**
 * XML에서 특별한 뜻을 가진 글자(& < > " ')를 안전한 표기로 바꿉니다. &를 가장 먼저 바꿔야 합니다.
 */
const escapeXml = (text: string) =>
  text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

/**
 * 날짜(YYYY-MM-DD)를 한국 시간 정오로 읽어, 시간대에 따라 하루가 어긋나지 않게 합니다.
 */
const dateToTime = (date: string) => Date.parse(`${date}T12:00:00+09:00`);

/**
 * 릴리스마다 글 하나를 만듭니다.
 */
function releaseItems(input: FeedInput): FeedItem[] {
  const copy = COPY[input.locale];
  return (
    input.releases
      // 1.0.0 이전(0.x) 릴리스는 싣지 않습니다.
      .filter((release) => Number(release.version.split('.')[0]) >= 1)
      .map((release) => ({
        guid: `snb-release-${release.version}`,
        title:
          // 요약은 한국어로만 있으므로, 영어 피드는 버전만 제목으로 씁니다.
          input.locale === 'ko' && release.summary
            ? `${copy.release(release.version)} — ${release.summary}`
            : copy.release(release.version),
        // 글을 누르면 GitHub 릴리스로 갑니다.
        link: `${REPO_URL}/releases/tag/v${release.version}`,
        description: input.locale === 'ko' && release.summary ? release.summary : copy.releaseFallback,
        time: dateToTime(release.date),
      }))
  );
}

/**
 * 시드 버전이 처음 적힌 릴리스(가장 오래된 것)의 날짜를 찾습니다.
 */
function seedVersionTimes(releases: ChangelogRelease[]): Map<number, number> {
  const times = new Map<number, number>();
  // 오래된 릴리스부터 보도록 뒤집습니다(원본을 바꾸지 않게 복사한 뒤).
  for (const release of [...releases].reverse()) {
    for (const seedVersion of release.seedVersions) {
      // 처음 나온 날짜만 기록합니다.
      if (!times.has(seedVersion)) times.set(seedVersion, dateToTime(release.date));
    }
  }
  return times;
}

/**
 * 같은 시드 버전에 들어온 도검들을 묶어 글 하나로 만듭니다.
 */
function swordItems(input: FeedInput): FeedItem[] {
  const copy = COPY[input.locale];
  const times = seedVersionTimes(input.releases);
  // 날짜를 찾지 못한 시드 버전은 가장 오래된 릴리스 날짜로 둡니다.
  const fallbackTime =
    input.releases.length > 0 ? dateToTime(input.releases[input.releases.length - 1]?.date ?? '') : 0;
  // 시드 버전별로 도검을 모읍니다.
  const groups = new Map<number, FeedSword[]>();
  for (const sword of input.swords) {
    const version = input.addedIn(sword.id);
    // 처음부터 있던 도검은 건너뜁니다.
    if (version <= LAUNCH_SEED_VERSION) continue;
    groups.set(version, [...(groups.get(version) ?? []), sword]);
  }
  // 영어 피드의 링크에는 /en을 붙입니다.
  const prefix = input.locale === 'en' ? '/en' : '';
  return [...groups.entries()].map(([version, swords]) => {
    // 언어에 맞는 이름을 씁니다.
    const names = swords.map((sword) => (input.locale === 'en' ? sword.nameEn : sword.name));
    const first = swords[0];
    return {
      guid: `snb-swords-seed-${version}`,
      title: copy.added(swords.length, names[0] ?? ''),
      // 글을 누르면 묶음의 첫 도검 상세로 갑니다.
      link: `${SITE.url}${prefix}/swords/${first?.slug ?? ''}`,
      // 이름은 12개까지만 적고 나머지는 '외 n점'으로 줄입니다.
      description: copy.addedBody(names.slice(0, NAMES_PER_ITEM), Math.max(0, names.length - NAMES_PER_ITEM)),
      time: times.get(version) ?? fallbackTime,
    };
  });
}

/**
 * 도검 추가 소식과 버전별로 바뀐 점을 RSS 2.0(XML 문자열)으로 만듭니다.
 */
export function buildFeedXml(input: FeedInput): string {
  const copy = COPY[input.locale];
  // 두 종류의 글을 합쳐 최신순으로 정렬하고 30개만 남깁니다.
  const items = [...releaseItems(input), ...swordItems(input)].sort((a, b) => b.time - a.time).slice(0, MAX_ITEMS);
  // 이 피드 자신의 주소입니다(RSS 권장 사항).
  const selfUrl = `${SITE.url}${input.locale === 'en' ? '/en' : ''}/feed.xml`;
  // 가장 최근 글의 시각이 피드의 마지막 갱신 시각입니다.
  const last = items[0]?.time ?? 0;
  // 글마다 <item> 조각을 만듭니다. 값은 모두 escapeXml을 거칩니다.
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
  // 전체 XML입니다. 백틱 문자열(템플릿 리터럴)은 여러 줄과 ${값}을 그대로 쓸 수 있습니다.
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
