// 검 이야기 자료의 테스트입니다.
import { describe, expect, it } from 'vitest';

import { SEED_SWORDS } from '@snb/mocks';

import { taleOf, TALES } from './tales';

describe('검 이야기', () => {
  it('이야기에 나오는 도검이 모두 목록에 있고, 주소 이름이 겹치지 않는다', () => {
    const slugs = new Set(SEED_SWORDS.map((sword) => sword.slug));
    for (const tale of TALES) for (const sword of tale.swords) expect(slugs, `${tale.slug}: ${sword}`).toContain(sword);
    expect(new Set(TALES.map((tale) => tale.slug)).size).toBe(TALES.length);
  });

  it('두 언어의 글과 출처가 빠짐없이 있다', () => {
    for (const { slug, when, where, title, lead, body, sources } of TALES) {
      expect(sources.length, slug).toBeGreaterThan(0);
      for (const text of [when, where, title, lead, ...body, ...sources]) {
        expect(text.ko.trim(), slug).not.toBe('');
        expect(text.en, slug).not.toMatch(/[가-힣]/);
      }
    }
  });

  it('도검에서 이야기를 찾을 때 그 도검이 대표인 이야기를 먼저 고른다', () => {
    expect(taleOf('falx')?.slug).toBe('dacian-falx');
    expect(taleOf('gladius')?.slug).toBe('cannae');
    expect(taleOf('hwando')).toBeUndefined();
  });
});
