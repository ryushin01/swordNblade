import { SEED_SWORDS } from '@snb/mocks';
import { seedAddedIn } from '@snb/mocks/seed-bundle';

import { SITE } from '@/shared/config';

import { parseChangelog } from './changelog';
import { buildFeedXml, type FeedSword } from './feed';

const RELEASES = parseChangelog(`## 1.2.0 - 2026-11-20

게임·작품 속 검을 더했습니다.

- 시드 버전 12

## 1.1.0 - 2026-11-20

단검·대검을 보충했습니다.

- 시드 버전 11

## 1.0.0 - 2026-11-19

첫 정식 버전입니다.
`);

const SWORDS: FeedSword[] = [
  { id: 'a', slug: 'old-a', name: '옛 검', nameEn: 'Old Blade' },
  { id: 'b', slug: 'new-b', name: '새 검 & 칼집', nameEn: 'New <Blade>' },
  { id: 'c', slug: 'new-c', name: '또 다른 검', nameEn: 'Another Blade' },
];
const ADDED: Record<string, number> = { a: 1, b: 12, c: 12 };

function parse(xml: string): Document {
  return new DOMParser().parseFromString(xml, 'application/xml');
}

describe('buildFeedXml', () => {
  const ko = buildFeedXml({ locale: 'ko', releases: RELEASES, swords: SWORDS, addedIn: (id) => ADDED[id] ?? 1 });

  it('올바른 XML이고 채널 정보가 있다', () => {
    const doc = parse(ko);
    expect(doc.querySelector('parsererror')).toBeNull();
    expect(doc.documentElement.tagName).toBe('rss');
    expect(doc.querySelector('channel > title')?.textContent).toContain(SITE.nameKo);
    expect(doc.querySelector('channel > link')?.textContent).toBe(SITE.url);
    expect(doc.querySelector('channel > language')?.textContent).toBe('ko');
  });

  it('항목마다 제목·절대 주소·guid·날짜·설명이 있다', () => {
    const items = [...parse(ko).querySelectorAll('item')];
    expect(items.length).toBeGreaterThan(0);
    for (const item of items) {
      expect(item.querySelector('title')?.textContent?.trim()).toBeTruthy();
      expect(item.querySelector('link')?.textContent).toMatch(/^https?:\/\//);
      expect(item.querySelector('guid')?.textContent).toBeTruthy();
      expect(Number.isNaN(Date.parse(item.querySelector('pubDate')?.textContent ?? ''))).toBe(false);
      expect(item.querySelector('description')?.textContent?.trim()).toBeTruthy();
    }
  });

  it('guid가 겹치지 않고 최신 항목이 위에 온다', () => {
    const items = [...parse(ko).querySelectorAll('item')];
    const guids = items.map((item) => item.querySelector('guid')?.textContent);
    expect(new Set(guids).size).toBe(guids.length);
    const times = items.map((item) => Date.parse(item.querySelector('pubDate')?.textContent ?? ''));
    expect(times).toEqual([...times].sort((a, b) => b - a));
  });

  it('시드 버전별로 새 도검을 묶고 그 시드 버전이 처음 적힌 릴리스 날짜를 쓴다', () => {
    const items = [...parse(ko).querySelectorAll('item')];
    const added = items.find((item) => item.querySelector('guid')?.textContent === 'snb-swords-seed-12');
    expect(added?.querySelector('title')?.textContent).toContain('2점');
    expect(added?.querySelector('link')?.textContent).toBe(`${SITE.url}/swords/new-b`);
    expect(added?.querySelector('pubDate')?.textContent).toContain('20 Nov 2026');
    expect(items.some((item) => item.querySelector('guid')?.textContent === 'snb-swords-seed-1')).toBe(false);
  });

  it('릴리스는 GitHub 릴리스 주소로 잇는다', () => {
    const items = [...parse(ko).querySelectorAll('item')];
    const release = items.find((item) => item.querySelector('guid')?.textContent === 'snb-release-1.2.0');
    expect(release?.querySelector('link')?.textContent).toBe(
      'https://github.com/ryushin01/swordNblade/releases/tag/v1.2.0',
    );
    expect(release?.querySelector('title')?.textContent).toContain('v1.2.0');
  });

  it('영어 피드는 영어 이름과 /en 주소를 쓰고 특수문자를 이스케이프한다', () => {
    const en = buildFeedXml({ locale: 'en', releases: RELEASES, swords: SWORDS, addedIn: (id) => ADDED[id] ?? 1 });
    const doc = parse(en);
    expect(doc.querySelector('parsererror')).toBeNull();
    expect(doc.querySelector('channel > language')?.textContent).toBe('en');
    const added = [...doc.querySelectorAll('item')].find(
      (item) => item.querySelector('guid')?.textContent === 'snb-swords-seed-12',
    );
    expect(added?.querySelector('link')?.textContent).toBe(`${SITE.url}/en/swords/new-b`);
    expect(added?.querySelector('description')?.textContent).toContain('New <Blade>');
    expect(en).not.toContain('새 검');
  });

  it('항목은 30개를 넘기지 않는다', () => {
    const many = Array.from({ length: 80 }, (_, index) => `## 1.${index}.0 - 2026-11-20\n\n릴리스 ${index}.\n`).join(
      '\n',
    );
    const xml = buildFeedXml({ locale: 'ko', releases: parseChangelog(many), swords: [], addedIn: () => 1 });
    expect(parse(xml).querySelectorAll('item').length).toBeLessThanOrEqual(30);
  });

  it('실제 시드로도 올바른 XML을 만든다', () => {
    const xml = buildFeedXml({ locale: 'ko', releases: [], swords: SEED_SWORDS, addedIn: seedAddedIn });
    const doc = parse(xml);
    expect(doc.querySelector('parsererror')).toBeNull();
    expect(doc.querySelectorAll('item').length).toBeGreaterThan(0);
  });
});
