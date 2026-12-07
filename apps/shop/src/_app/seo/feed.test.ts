// 실제 시드로도 확인하려고 가져옵니다.
import { SEED_SWORDS } from '@snb/mocks';
import { seedAddedIn } from '@snb/mocks/seed-bundle';

// 사이트 주소·이름입니다.
import { SITE } from '@/shared/config';

// 예시 CHANGELOG를 해석하는 함수와 테스트 대상입니다.
import { parseChangelog } from './changelog';
import { buildFeedXml, type FeedSword } from './feed';

// 테스트용 릴리스 세 개입니다. 1.2.0에서 시드 버전 12가 처음 나옵니다.
const RELEASES = parseChangelog(`## 1.2.0 - 2026-11-20

게임·작품 속 검을 더했습니다.

- 시드 버전 12

## 1.1.0 - 2026-11-20

단검·대검을 보충했습니다.

- 시드 버전 11

## 1.0.0 - 2026-11-19

첫 정식 버전입니다.
`);

// 테스트용 도검 세 점입니다. 이름에 &와 <>를 넣어 XML 이스케이프를 확인합니다.
const SWORDS: FeedSword[] = [
  { id: 'a', slug: 'old-a', name: '옛 검', nameEn: 'Old Blade' },
  { id: 'b', slug: 'new-b', name: '새 검 & 칼집', nameEn: 'New <Blade>' },
  { id: 'c', slug: 'new-c', name: '또 다른 검', nameEn: 'Another Blade' },
];
// 도검이 들어온 시드 버전입니다. a는 처음부터(1), b·c는 12에서 들어왔습니다.
const ADDED: Record<string, number> = { a: 1, b: 12, c: 12 };

// 만든 XML을 실제 XML 해석기로 읽습니다. 형식이 틀리면 parsererror 요소가 생깁니다.
function parse(xml: string): Document {
  return new DOMParser().parseFromString(xml, 'application/xml');
}

describe('buildFeedXml', () => {
  // 한국어 피드를 한 번 만들어 여러 테스트가 함께 씁니다.
  const ko = buildFeedXml({ locale: 'ko', releases: RELEASES, swords: SWORDS, addedIn: (id) => ADDED[id] ?? 1 });

  it('올바른 XML이고 채널 정보가 있다', () => {
    const doc = parse(ko);
    // 해석 오류가 없어야 합니다.
    expect(doc.querySelector('parsererror')).toBeNull();
    // 뿌리 요소가 rss이고 채널 정보가 맞는지 봅니다.
    expect(doc.documentElement.tagName).toBe('rss');
    expect(doc.querySelector('channel > title')?.textContent).toContain(SITE.nameKo);
    expect(doc.querySelector('channel > link')?.textContent).toBe(SITE.url);
    expect(doc.querySelector('channel > language')?.textContent).toBe('ko');
  });

  it('항목마다 제목·절대 주소·guid·날짜·설명이 있다', () => {
    // 모든 글(item)을 꺼내 필수 항목이 비어 있지 않은지 하나씩 확인합니다.
    const items = [...parse(ko).querySelectorAll('item')];
    expect(items.length).toBeGreaterThan(0);
    for (const item of items) {
      expect(item.querySelector('title')?.textContent?.trim()).toBeTruthy();
      // 링크는 절대 주소(http로 시작)여야 합니다.
      expect(item.querySelector('link')?.textContent).toMatch(/^https?:\/\//);
      expect(item.querySelector('guid')?.textContent).toBeTruthy();
      // 날짜는 해석할 수 있는 형식이어야 합니다.
      expect(Number.isNaN(Date.parse(item.querySelector('pubDate')?.textContent ?? ''))).toBe(false);
      expect(item.querySelector('description')?.textContent?.trim()).toBeTruthy();
    }
  });

  it('guid가 겹치지 않고 최신 항목이 위에 온다', () => {
    const items = [...parse(ko).querySelectorAll('item')];
    // Set에 넣었을 때 개수가 같으면 겹치는 guid가 없는 것입니다.
    const guids = items.map((item) => item.querySelector('guid')?.textContent);
    expect(new Set(guids).size).toBe(guids.length);
    // 날짜가 최신순으로 정렬돼 있는지 봅니다.
    const times = items.map((item) => Date.parse(item.querySelector('pubDate')?.textContent ?? ''));
    expect(times).toEqual([...times].sort((a, b) => b - a));
  });

  it('시드 버전별로 새 도검을 묶고 그 시드 버전이 처음 적힌 릴리스 날짜를 쓴다', () => {
    const items = [...parse(ko).querySelectorAll('item')];
    // 시드 버전 12 묶음을 찾습니다.
    const added = items.find((item) => item.querySelector('guid')?.textContent === 'snb-swords-seed-12');
    // b와 c 두 점이 한 글로 묶입니다.
    expect(added?.querySelector('title')?.textContent).toContain('2점');
    // 링크는 묶음의 첫 도검 상세입니다.
    expect(added?.querySelector('link')?.textContent).toBe(`${SITE.url}/swords/new-b`);
    // 날짜는 시드 버전 12가 처음 적힌 1.2.0의 날짜입니다.
    expect(added?.querySelector('pubDate')?.textContent).toContain('20 Nov 2026');
    // 처음부터 있던 도검(시드 버전 1)은 새 소식이 아닙니다.
    expect(items.some((item) => item.querySelector('guid')?.textContent === 'snb-swords-seed-1')).toBe(false);
  });

  it('릴리스는 GitHub 릴리스 주소로 잇는다', () => {
    const items = [...parse(ko).querySelectorAll('item')];
    // 릴리스 글을 찾아 링크와 제목을 확인합니다.
    const release = items.find((item) => item.querySelector('guid')?.textContent === 'snb-release-1.2.0');
    expect(release?.querySelector('link')?.textContent).toBe(
      'https://github.com/ryushin01/swordNblade/releases/tag/v1.2.0',
    );
    expect(release?.querySelector('title')?.textContent).toContain('v1.2.0');
  });

  it('영어 피드는 영어 이름과 /en 주소를 쓰고 특수문자를 이스케이프한다', () => {
    // 영어 피드를 만듭니다.
    const en = buildFeedXml({ locale: 'en', releases: RELEASES, swords: SWORDS, addedIn: (id) => ADDED[id] ?? 1 });
    const doc = parse(en);
    expect(doc.querySelector('parsererror')).toBeNull();
    expect(doc.querySelector('channel > language')?.textContent).toBe('en');
    const added = [...doc.querySelectorAll('item')].find(
      (item) => item.querySelector('guid')?.textContent === 'snb-swords-seed-12',
    );
    // 주소에 /en이 붙습니다.
    expect(added?.querySelector('link')?.textContent).toBe(`${SITE.url}/en/swords/new-b`);
    // 해석된 글자에는 원래 이름(New <Blade>)이 그대로 보여야 합니다. XML 원문에서는 &lt; &gt;로 적혀 있습니다.
    expect(added?.querySelector('description')?.textContent).toContain('New <Blade>');
    // 한국어 이름은 섞이지 않습니다.
    expect(en).not.toContain('새 검');
  });

  it('항목은 30개를 넘기지 않는다', () => {
    // 릴리스 80개짜리 CHANGELOG를 만듭니다.
    const many = Array.from({ length: 80 }, (_, index) => `## 1.${index}.0 - 2026-11-20\n\n릴리스 ${index}.\n`).join(
      '\n',
    );
    const xml = buildFeedXml({ locale: 'ko', releases: parseChangelog(many), swords: [], addedIn: () => 1 });
    // 30개까지만 실립니다.
    expect(parse(xml).querySelectorAll('item').length).toBeLessThanOrEqual(30);
  });

  it('실제 시드로도 올바른 XML을 만든다', () => {
    // 실제 시드 도검으로도 형식이 깨지지 않는지 봅니다.
    const xml = buildFeedXml({ locale: 'ko', releases: [], swords: SEED_SWORDS, addedIn: seedAddedIn });
    const doc = parse(xml);
    expect(doc.querySelector('parsererror')).toBeNull();
    expect(doc.querySelectorAll('item').length).toBeGreaterThan(0);
  });
});
