import { parseChangelog } from './changelog';

const SAMPLE = `# 버전 기록

## 1.13.0 - 2026-11-23

쇼핑몰 디자인을 새로 입혔습니다. 기능과 데이터는 그대로입니다.

- 인트로: 첫 화면에 검은 무대를 추가
- 시드 버전 19, 공유 이미지 1장

## 1.12.0 - 2026-11-22

- 어드민: [bencho.dev](https://bencho.dev/)처럼 **겉모습**을 \`바꿈\`
- 시드 버전 18

## 0.1.0 - 2026-11-07

첫 버전.
`;

describe('parseChangelog', () => {
  it('버전·날짜·요약을 최신 순으로 읽는다', () => {
    const releases = parseChangelog(SAMPLE);
    expect(releases.map((release) => release.version)).toEqual(['1.13.0', '1.12.0', '0.1.0']);
    expect(releases[0]).toMatchObject({ date: '2026-11-23', summary: '쇼핑몰 디자인을 새로 입혔습니다.' });
  });

  it('첫 문단이 없으면 첫 목록 항목을 쓰고 마크다운 기호를 벗긴다', () => {
    expect(parseChangelog(SAMPLE)[1]?.summary).toBe('어드민: bencho.dev처럼 겉모습을 바꿈');
  });

  it('절에 적힌 시드 버전을 모은다', () => {
    const releases = parseChangelog(SAMPLE);
    expect(releases[0]?.seedVersions).toEqual([19]);
    expect(releases[1]?.seedVersions).toEqual([18]);
    expect(releases[2]?.seedVersions).toEqual([]);
  });

  it('요약이 길면 줄임표로 자른다', () => {
    const long = `## 1.0.0 - 2026-11-20\n\n${'가'.repeat(300)}\n`;
    const summary = parseChangelog(long)[0]?.summary ?? '';
    expect(summary.length).toBeLessThanOrEqual(140);
    expect(summary.endsWith('…')).toBe(true);
  });

  it('형식이 맞지 않는 제목은 건너뛴다', () => {
    expect(parseChangelog('## Unreleased\n\n- 아직\n')).toEqual([]);
  });
});
