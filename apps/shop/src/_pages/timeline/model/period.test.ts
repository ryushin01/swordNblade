// 역사 도검 분류인지 판정하는 함수입니다.
import { isHistorical } from '@snb/domain';
// 실제 시드 도검입니다.
import { SEED_SWORDS } from '@snb/mocks';

// 테스트 대상입니다.
import { earliestYear, periodOf } from './period';

describe('periodOf', () => {
  // it.each: 같은 검사를 여러 입력으로 반복합니다. [시대 글, 기대하는 시기] 쌍의 표입니다.
  it.each([
    ['고대 이집트 · 기원전 2천년기', 'bc2000'],
    ['고조선 · 기원전 10~4세기', 'bc1000'],
    ['다키아 · 기원전 1세기~2세기', 'bc1000'],
    ['삼국시대 · 4~6세기', 'ad1'],
    ['일본 · 헤이안~에도', 'ad500'],
    ['유럽 · 11~16세기', 'ad1000'],
    ['조선 후기 · 18세기', 'ad1700'],
    ['일본 · 메이지~1934', 'ad1700'],
    ['일본 · 1941~1945', 'ad1900'],
    ['오늘 · 역사 검술 연습', 'ad1900'],
    ['아라비아 · 전통', 'unknown'],
    // 제목의 %s 자리에 표의 값이 들어가 "…세기 → ad1" 같은 테스트 이름이 됩니다.
  ])('%s → %s', (era, expected) => {
    expect(periodOf(era)).toBe(expected);
  });

  it('시기 미상은 몇 점 안 된다', () => {
    // 역사 도검 가운데 연대를 알아내지 못한 것이 8점 이하여야 합니다. 시드가 늘어 미상이 많아지면 여기서 알게 됩니다.
    const unknown = SEED_SWORDS.filter((s) => isHistorical(s.category) && earliestYear(s.era) === null);
    expect(unknown.length).toBeLessThanOrEqual(8);
  });
});
