// 실제 시드 도검 수로 개수를 확인합니다.
import { SEED_SWORDS } from '@snb/mocks';

// 테스트 대상입니다.
import { TALES } from '@/entities/tale';
// 사이트 주소입니다.
import { SITE } from '@/shared/config';

import { buildSitemap } from './sitemap';

describe('buildSitemap', () => {
  it('홈, 비교, 연표, 대장간, 검 이야기, 모든 도검을 두 언어로 싣는다', () => {
    const entries = buildSitemap();
    // (도검 수 + 이야기 수 + 홈·비교·연표·대장간·이야기 목록 5개) × 두 언어입니다.
    expect(entries).toHaveLength((SEED_SWORDS.length + TALES.length + 5) * 2);
    // 영어 도검 주소가 들어 있는지 봅니다.
    expect(entries.map((entry) => entry.url)).toContain(`${SITE.url}/en/swords/ssangsudo`);
    // 항목마다 짝이 되는 언어 주소가 있어야 합니다.
    expect(entries[0]?.alternates?.languages).toHaveProperty('en');
  });
});
