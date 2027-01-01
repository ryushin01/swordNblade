// 대장간 규칙(주소 변환·무게 계산·닮은 도검)의 테스트입니다.
import { describe, expect, it } from 'vitest';

import { SEED_SWORDS } from '@snb/mocks';

import {
  DEFAULT_DESIGN,
  designArt,
  designQuery,
  measure,
  nearestSword,
  parseDesign,
  PRESET_KEYS,
  PRESETS,
} from './forge';

describe('주소와 설계', () => {
  it('설계를 주소로 바꿨다가 읽으면 그대로 돌아온다', () => {
    for (const key of PRESET_KEYS) {
      const design = { ...PRESETS[key], name: '달 그림자' };
      expect(parseDesign(new URLSearchParams(designQuery(design)))).toEqual(design);
    }
  });

  it('주소가 비었거나 엉뚱한 값이면 기본값과 범위 안의 값으로 읽는다', () => {
    expect(parseDesign(new URLSearchParams())).toEqual(DEFAULT_DESIGN);
    const design = parseDesign(
      new URLSearchParams({ shape: 'laser', length: '99999', width: 'NaN', grip: '-5', name: '가'.repeat(50) }),
    );
    expect(design.shape).toBe(DEFAULT_DESIGN.shape);
    expect(design.length).toBe(1200);
    expect(design.width).toBe(DEFAULT_DESIGN.width);
    expect(design.grip).toBe(80);
    expect(design.name).toHaveLength(20);
  });

  it('양날 칼에는 휘어짐과 물결무늬를 넣지 않는다', () => {
    const design = parseDesign(new URLSearchParams({ shape: 'straight', curve: '40', mark: 'hamon' }));
    expect(design.curve).toBe(0);
    expect(design.mark).toBe('none');
    expect(designArt({ ...PRESETS.katana, shape: 'straight' }).blade).toMatchObject({ curve: 0, hamon: false });
  });
});

describe('무게와 균형', () => {
  it('한손검 밑그림은 실제 아밍 소드와 비슷한 무게(900~1400g)와 균형점(5~15cm)이 나온다', () => {
    const { weight, balance, hands } = measure(PRESETS.knight);
    expect(weight).toBeGreaterThan(900);
    expect(weight).toBeLessThan(1400);
    expect(balance).toBeGreaterThan(50);
    expect(balance).toBeLessThan(150);
    expect(hands).toBe('one');
  });

  it('두꺼우면 무거워지고, 끝장식을 떼면 균형점이 칼끝 쪽으로 간다', () => {
    const base = measure(DEFAULT_DESIGN);
    expect(measure({ ...DEFAULT_DESIGN, thickness: 8 }).weight).toBeGreaterThan(base.weight);
    expect(measure({ ...DEFAULT_DESIGN, pommel: 'none' }).balance).toBeGreaterThan(base.balance);
    expect(measure({ ...DEFAULT_DESIGN, material: 'wood' }).weight).toBeLessThan(base.weight);
  });
});

describe('닮은 도검', () => {
  it('일본도 밑그림은 일본도를, 물결 대검은 물결 칼날의 대검을 찾는다', () => {
    expect(nearestSword(PRESETS.katana, SEED_SWORDS)?.slug).toBe('uchigatana');
    expect(nearestSword(PRESETS.giant, SEED_SWORDS)).toMatchObject({
      kind: 'great',
      art: { blade: { edge: 'double' } },
    });
    expect(nearestSword(PRESETS.giant, SEED_SWORDS)?.art.blade.wave).toBeGreaterThan(0);
  });

  it('신화·작품 속 도검은 고르지 않는다', () => {
    expect(
      nearestSword(
        DEFAULT_DESIGN,
        SEED_SWORDS.filter((sword) => sword.category === 'legend'),
      ),
    ).toBeUndefined();
  });
});
