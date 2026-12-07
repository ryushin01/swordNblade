// 시드 도검 목록 전체의 약속(id·slug가 겹치지 않음, 번역이 있음, 제원이 말이 됨 등)을 검사합니다.
// 테스트는 describe(묶음) 안의 it(한 가지 약속)으로 이루어지고, expect로 "이래야 한다"를 적습니다.
import { describe, expect, it } from 'vitest';

import { isHistorical } from '@snb/domain';

import { SEED_SWORDS } from '../seed';
import { seedAddedIn } from '../seed-bundle';
import {
  CATALOG_V11_IDS,
  CATALOG_V12_IDS,
  CATALOG_V13_IDS,
  CATALOG_V14_IDS,
  CATALOG_V15_IDS,
  CATALOG_V18_IDS,
  CATALOG_V20_IDS,
} from './index';

describe('시드 도검 목록', () => {
  it('id, 주소(slug), 이름이 겹치지 않는다', () => {
    for (const key of ['id', 'slug', 'name', 'nameEn'] as const) {
      const values = SEED_SWORDS.map((sword) => sword[key]);
      const duplicates = values.filter((value, index) => values.indexOf(value) !== index);
      expect(duplicates, key).toEqual([]);
    }
  });

  it('역사 도검 125점, 신화·전설 114점, 전설 금속 35점, 판타지 창작 12점, 게임·작품 속 검 88점, 모두 374점이 있다', () => {
    expect(SEED_SWORDS).toHaveLength(374);
    expect(SEED_SWORDS.filter((sword) => isHistorical(sword.category))).toHaveLength(125);
    expect(SEED_SWORDS.filter((sword) => sword.category === 'legend')).toHaveLength(114);
    expect(SEED_SWORDS.filter((sword) => sword.category === 'metal')).toHaveLength(35);
    expect(SEED_SWORDS.filter((sword) => sword.category === 'fantasy')).toHaveLength(12);
    expect(SEED_SWORDS.filter((sword) => sword.category === 'fiction')).toHaveLength(88);
  });

  it('원작의 합체검으로 바꾼 삼합 대검은 시드에서 뺐다', () => {
    expect(SEED_SWORDS.some((sword) => sword.id === 'sw-threefold-greatsword')).toBe(false);
  });

  it('1.2.0에 더한 게임·작품 속 검 10점은 시드 버전 12에 들어온 도검으로 적혀 있다', () => {
    expect(CATALOG_V12_IDS).toHaveLength(10);
    for (const id of CATALOG_V12_IDS) {
      expect(SEED_SWORDS.find((sword) => sword.id === id)?.category, id).toBe('fiction');
      expect(seedAddedIn(id), id).toBe(12);
    }
  });

  it('1.3.0에 더한 Fate 시리즈와 다른 작품의 검 27점은 시드 버전 13에 들어온 게임·작품 속 검으로 적혀 있다', () => {
    expect(CATALOG_V13_IDS).toHaveLength(27);
    for (const id of CATALOG_V13_IDS) {
      expect(SEED_SWORDS.find((sword) => sword.id === id)?.category, id).toBe('fiction');
      expect(seedAddedIn(id), id).toBe(13);
    }
  });

  it('1.5.0에 더한 「가공의 도검」 3단계 1차 16점은 시드 버전 14에 들어온 게임·작품 속 검으로 적혀 있다', () => {
    expect(CATALOG_V14_IDS).toHaveLength(16);
    for (const id of CATALOG_V14_IDS) {
      expect(SEED_SWORDS.find((sword) => sword.id === id)?.category, id).toBe('fiction');
      expect(seedAddedIn(id), id).toBe(14);
    }
  });

  it('1.6.0에 더한 3단계 2차 30점은 시드 버전 15에 들어온 게임·작품 속 검으로 적혀 있다', () => {
    expect(CATALOG_V15_IDS).toHaveLength(30);
    for (const id of CATALOG_V15_IDS) {
      expect(SEED_SWORDS.find((sword) => sword.id === id)?.category, id).toBe('fiction');
      expect(seedAddedIn(id), id).toBe(15);
    }
  });

  it('1.10.0에 더한 미뤘던 검 5점은 시드 버전 18에 들어온 게임·작품 속 검으로 적혀 있다', () => {
    expect(CATALOG_V18_IDS).toHaveLength(5);
    for (const id of CATALOG_V18_IDS) {
      expect(SEED_SWORDS.find((sword) => sword.id === id)?.category, id).toBe('fiction');
      expect(seedAddedIn(id), id).toBe(18);
    }
  });

  it('1.16.0에 더한 40점(전설 금속 35점, 칠지도 등 5점)은 시드 버전 20에 들어온 도검으로 적혀 있다', () => {
    expect(CATALOG_V20_IDS).toHaveLength(40);
    for (const id of CATALOG_V20_IDS) expect(seedAddedIn(id), id).toBe(20);
  });

  it('전설 금속은 금속 일곱 가지마다 장검·단검·레이피어·대검·도 다섯 형태를 고르게 두고, 날을 세우지 않은 장식품이다', () => {
    const metals = SEED_SWORDS.filter((sword) => sword.category === 'metal');
    const byMaterial = new Map<string, typeof metals>();
    for (const sword of metals) {
      const material = sword.art.blade.material ?? 'steel';
      byMaterial.set(material, [...(byMaterial.get(material) ?? []), sword]);
    }
    expect([...byMaterial.keys()].sort()).toEqual([
      'adamantite',
      'damascus',
      'hihiirokane',
      'meteoric',
      'mithril',
      'orichalcum',
      'uru',
    ]);
    for (const [material, swords] of byMaterial) {
      expect(swords.map((sword) => sword.kind).sort(), material).toEqual([
        'curved',
        'dagger',
        'great',
        'straight',
        'straight',
      ]);
    }
    for (const sword of metals) {
      expect(sword.specs.edge, sword.id).toBe('blunt');
      // 상품 설명에 금속의 전승 유래(이야기)와 영어 번역이 있습니다.
      expect(sword.stories.length, sword.id).toBeGreaterThan(0);
      expect(sword.translations?.en?.stories.length, sword.id).toBe(sword.stories.length);
    }
  });

  it('칠지도는 가지 셋씩과 금상감 명문으로 그리고, 연표에 놓을 수 있는 4세기 백제의 동양 도검이다', () => {
    const chiljido = SEED_SWORDS.find((sword) => sword.slug === 'chiljido');
    expect(chiljido?.category).toBe('east');
    expect(chiljido?.era).toContain('4세기');
    expect(chiljido?.art.blade.branches).toBe(3);
    expect(chiljido?.art.blade.inscription).toBe('inlay');
    expect(chiljido?.stories.map((story) => story.when)).toEqual(['369년', '8세기', '1874년']);
  });

  it('1.1.0에 더한 33점(삼합 대검 뺌)은 시드 버전 11에 들어온 도검으로 적혀 있다', () => {
    expect(CATALOG_V11_IDS).toHaveLength(33);
    for (const id of CATALOG_V11_IDS) {
      expect(
        SEED_SWORDS.some((sword) => sword.id === id),
        id,
      ).toBe(true);
      expect(seedAddedIn(id), id).toBe(11);
    }
  });

  it('판타지 창작 도검은 어느 작품의 검도 옮기지 않은 창작품이라고 한국어·영어로 밝힌다', () => {
    for (const sword of SEED_SWORDS.filter((item) => item.category === 'fantasy')) {
      expect(sword.description, sword.slug).toContain('특정 작품의 검을 옮기지 않고');
      expect(sword.translations?.en?.description, sword.slug).toContain('not a copy of any work');
    }
  });

  it('게임·작품 속 검은 원작과 출전을 밝히고, 권리자와 관계없는 비공식 팬 재현품이라고 한국어·영어로 적는다', () => {
    for (const sword of SEED_SWORDS.filter((item) => item.category === 'fiction')) {
      expect(sword.description, sword.slug).toContain('비공식 팬 재현품');
      expect(sword.translations?.en?.description, sword.slug).toContain('unofficial fan replica');
      expect(sword.era, sword.slug).toMatch(/·\s*\d{4}$/);
    }
  });

  it('모든 도검에 영어 글이 있고, 제원과 그림의 칼날 길이가 같다', () => {
    for (const sword of SEED_SWORDS) {
      expect(sword.translations?.en?.summary, sword.slug).toBeTruthy();
      expect(sword.specs.totalLength, sword.slug).toBeGreaterThan(sword.specs.bladeLength);
      expect(sword.art.blade.length, sword.slug).toBe(sword.specs.bladeLength);
    }
  });

  it('신화·전설 재현품과 판타지·게임 창작품은 날을 세우지 않는다', () => {
    expect(SEED_SWORDS.filter((sword) => !isHistorical(sword.category) && sword.specs.edge === 'sharp')).toEqual([]);
  });
});
