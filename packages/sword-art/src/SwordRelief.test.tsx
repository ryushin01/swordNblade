// 도검 부조 SVG가 모든 시드 도검과 모든 확대 구도에서 깨진 숫자(NaN 등) 없이 그려지는지 검사합니다.
// 테스트는 describe(묶음) 안의 it(한 가지 약속)으로 이루어지고, expect로 "이래야 한다"를 적습니다.
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { SEED_SWORDS } from '@snb/mocks';

import { localBounds, type ReliefFocus } from './geometry';
import { BladeMark } from './Logo';
import { SwordRelief } from './SwordRelief';

import type { SwordArt } from '@snb/domain';

const FOCUSES: ReliefFocus[] = ['full', 'hilt', 'tip', 'guard', 'mid', 'sleeve'];
/** 그려진 좌표·크기에 계산이 틀린 값이 섞이면 SVG가 깨지거나 사라집니다. */
const BROKEN = /NaN|Infinity|undefined/;

describe('SwordRelief', () => {
  it('모든 시드 도검을 목록·상세 틀과 갤러리의 모든 시점으로 예외 없이, 틀린 숫자 없이 그린다', () => {
    for (const sword of SEED_SWORDS) {
      for (const frame of ['catalog', 'fit'] as const) {
        const markup = renderToStaticMarkup(<SwordRelief art={sword.art} frame={frame} />);
        expect(markup, `${sword.slug} ${frame}`).toMatch(/^<svg[^>]*viewBox="[-\d. ]+"/);
        expect(markup, `${sword.slug} ${frame}`).not.toMatch(BROKEN);
      }
      for (const focus of FOCUSES) {
        const markup = renderToStaticMarkup(<SwordRelief art={sword.art} focus={focus} />);
        expect(markup, `${sword.slug} ${focus}`).not.toMatch(BROKEN);
      }
    }
    // 213점 × 8가지(약 1,700번)를 그리므로 기본 기한(5초)보다 넉넉히 둡니다.
  }, 60_000);

  it('이름이 있으면 role="img"와 이름을 붙이고, 없으면 장식으로 숨긴다', () => {
    const art = SEED_SWORDS[0]!.art;
    expect(renderToStaticMarkup(<SwordRelief art={art} label="쌍수도 부조" />)).toMatch(
      /^<svg[^>]*role="img"[^>]*aria-label="쌍수도 부조"/,
    );
    const decorative = renderToStaticMarkup(<SwordRelief art={art} />);
    expect(decorative).toMatch(/^<svg[^>]*aria-hidden="true"/);
    expect(decorative).not.toContain('role="img"');
  });

  it('화면 전환 짝을 달면 쪽마다 다른 data 속성을 붙이고, 한 화면의 여러 부조는 필터 id가 겹치지 않는다', () => {
    const art = SEED_SWORDS[0]!.art;
    expect(renderToStaticMarkup(<SwordRelief art={art} transition={{ side: 'exit', key: 'ssangsudo' }} />)).toContain(
      'data-hero-exit-key="ssangsudo"',
    );
    expect(renderToStaticMarkup(<SwordRelief art={art} transition={{ side: 'enter', key: 'ssangsudo' }} />)).toContain(
      'data-hero-enter-key="ssangsudo"',
    );
    const page = renderToStaticMarkup(
      <>
        <SwordRelief art={art} />
        <SwordRelief art={art} />
      </>,
    );
    const ids = [...page.matchAll(/<filter id="([^"]+)"/g)].map((match) => match[1]);
    expect(ids).toHaveLength(2);
    expect(new Set(ids).size).toBe(2);
  });
});

describe('SwordRelief 칼날 장식', () => {
  const base: SwordArt = {
    blade: { length: 900, width: 80, curve: 0, edge: 'single', tip: 'clip' },
    guard: { type: 'block', width: 160, color: '#4a4a4e' },
    grip: { length: 300, color: '#2a2622', wrap: 'ribbed' },
    pommel: { type: 'ring', color: '#4a4a4e' },
  };
  const count = (markup: string, tag: string) => markup.split(`<${tag}`).length - 1;
  const draw = (blade: Partial<SwordArt['blade']>) =>
    renderToStaticMarkup(<SwordRelief art={{ ...base, blade: { ...base.blade, ...blade } }} />);

  it('합체 칼날(segments)은 판 사이 이음선과 판마다 볼트를 높이·채색 두 층에 새긴다', () => {
    const plain = draw({});
    const three = draw({ segments: 3 });
    // 판 세 장: 이음선 2개, 볼트는 판마다 2개(바깥·안쪽 원) × 두 층
    expect(count(three, 'polyline') - count(plain, 'polyline')).toBe(2 * 2);
    expect(count(three, 'circle') - count(plain, 'circle')).toBe(3 * 2 * 2 * 2);
    expect(three).not.toMatch(BROKEN);
  });

  it('판 수는 2~4장으로 맞춘다', () => {
    expect(count(draw({ segments: 9 }), 'polyline')).toBe(count(draw({ segments: 4 }), 'polyline'));
    expect(count(draw({ segments: 1 }), 'polyline')).toBe(count(draw({ segments: 2 }), 'polyline'));
  });

  it('사복검 마디(links)는 마디마다 V자 이음선과 핀을 새긴다', () => {
    const plain = draw({});
    const linked = draw({ links: 8 });
    expect(count(linked, 'polyline') - count(plain, 'polyline')).toBe(8 * 2);
    expect(count(linked, 'circle') - count(plain, 'circle')).toBe(8 * 2);
    expect(linked).not.toMatch(BROKEN);
  });

  it('수정 칼날은 옅은 청색으로 칠하고 능선과 면 경계를 새긴다', () => {
    const steel = draw({ edge: 'double', tip: 'spear' });
    const crystal = draw({ edge: 'double', tip: 'spear', material: 'crystal' });
    expect(crystal).toContain('#8fb8cc');
    expect(steel).not.toContain('#8fb8cc');
    expect(count(crystal, 'polyline') - count(steel, 'polyline')).toBeGreaterThanOrEqual(2 * 4);
    expect(crystal).not.toMatch(BROKEN);
  });

  it('칼날 표면 장식(능선·홈·이음선 등)은 칼날 외곽선으로 잘라 칼날 밖으로 나가지 않는다', () => {
    const markup = draw({ tip: 'angled', ridge: true, segments: 3 });
    const clipId = markup.match(/<clipPath id="([^"]+-blade)">/)?.[1];
    expect(clipId).toBeTruthy();
    // 높이·채색 두 층의 장식 묶음이 같은 외곽선으로 잘립니다.
    expect(markup.split(`clip-path="url(#${clipId})"`).length - 1).toBe(2);
  });

  it('강철 칼날에 색을 지정하면 기본 강철보다 진하게 칠해, 어둡거나 붉은 칼날이 옅어지지 않는다', () => {
    const opacityOf = (markup: string, fill: string) =>
      Number(markup.match(new RegExp(`fill="${fill}" fill-opacity="([0-9.]+)"`))?.[1]);
    expect(opacityOf(draw({}), '#bfc5ca')).toBe(0.55);
    expect(opacityOf(draw({ color: '#1f2420' }), '#1f2420')).toBe(0.9);
    // 다른 재질은 재질 진하기를 그대로 씁니다.
    expect(opacityOf(draw({ material: 'bronze', color: '#a0702a' }), '#a0702a')).toBe(0.8);
  });

  it('메달리온 문양(손바닥·십자·별)은 두 층에 문양 경로를 하나씩 더 그린다', () => {
    const medallion = { at: 0.5, size: 0.6, color: '#e8b830' };
    const plain = draw({ medallion });
    for (const emblem of ['hand', 'cross', 'star'] as const) {
      const marked = draw({ medallion: { ...medallion, emblem } });
      expect(count(marked, 'path') - count(plain, 'path'), emblem).toBe(2);
      expect(marked).not.toMatch(BROKEN);
    }
  });

  it('나란한 두 번째 칼날(twin)은 두 층에 칼날을 하나씩 더 그리고, 그림 범위를 칼등 쪽으로 넓힌다', () => {
    const plain = draw({});
    const twin = draw({ twin: { width: 30, gap: 12, length: 0.8 } });
    expect(count(twin, 'path') - count(plain, 'path')).toBe(2);
    expect(twin).not.toMatch(BROKEN);
    const art = (blade: Partial<SwordArt['blade']>) => ({ ...base, blade: { ...base.blade, ...blade } });
    // 코등이(너비 160)보다 칼등 쪽으로 더 나가는 두 번째 칼날이면 그림 범위가 그만큼 넓어집니다.
    expect(localBounds(art({ twin: { width: 60, gap: 20 } })).minX).toBeLessThan(localBounds(art({})).minX - 30);
  });

  it('열쇠 이빨(keyBit)은 칼끝 날 쪽에 두 층으로 그리고, 그림 범위를 날 쪽으로 넓힌다', () => {
    const plain = draw({});
    const key = draw({ keyBit: true });
    expect(count(key, 'path') - count(plain, 'path')).toBe(2);
    expect(key).not.toMatch(BROKEN);
    const art = (blade: Partial<SwordArt['blade']>) => ({ ...base, blade: { ...base.blade, ...blade } });
    expect(localBounds(art({ keyBit: true })).maxX).toBeGreaterThan(localBounds(art({})).maxX + 40);
  });

  it('전설 금속 칼날은 금속마다 다른 바탕 빛깔로 칠하고, 표면 무늬를 두 층에 새긴다', () => {
    const steel = draw({ edge: 'double', tip: 'spear' });
    const colors: Array<[NonNullable<SwordArt['blade']['material']>, string]> = [
      ['mithril', '#a9c5de'],
      ['orichalcum', '#c46a36'],
      ['adamantite', '#26323f'],
      ['damascus', '#949ba2'],
      ['meteoric', '#6b655d'],
      ['hihiirokane', '#b5301e'],
      ['uru', '#4a5570'],
    ];
    const drawn = new Set<string>();
    for (const [material, color] of colors) {
      const markup = draw({ edge: 'double', tip: 'spear', material });
      expect(markup, material).toContain(color);
      expect(steel).not.toContain(color);
      // 표면 무늬가 강철보다 도형을 더 그립니다(두 층).
      const shapes = (text: string) => count(text, 'path') + count(text, 'polyline') + count(text, 'circle');
      expect(shapes(markup) - shapes(steel), material).toBeGreaterThanOrEqual(2 * 2);
      expect(markup, material).not.toMatch(BROKEN);
      drawn.add(markup);
    }
    expect(drawn.size).toBe(7);
  });

  it('가지(branches)는 한쪽에 n개씩 두 층으로 그리고, 그림 범위를 양옆으로 넓힌다', () => {
    const plain = draw({ edge: 'double', tip: 'spear' });
    const seven = draw({ edge: 'double', tip: 'spear', branches: 3 });
    expect(count(seven, 'path') - count(plain, 'path')).toBe(3 * 2 * 2);
    expect(count(draw({ edge: 'double', tip: 'spear', branches: 9 }), 'path') - count(plain, 'path')).toBe(4 * 2 * 2);
    expect(seven).not.toMatch(BROKEN);
    const art = (blade: Partial<SwordArt['blade']>) => ({ ...base, blade: { ...base.blade, ...blade } });
    expect(localBounds(art({ branches: 3 })).maxX).toBeGreaterThan(localBounds(art({})).maxX + 80);
    expect(localBounds(art({ branches: 3 })).minX).toBeLessThan(localBounds(art({})).minX - 80);
  });

  it('금상감 명문(inlay)은 칼날 가운데에 글자 획을 두 층으로 새긴다', () => {
    const plain = draw({});
    const inlay = draw({ inscription: 'inlay' });
    expect(count(inlay, 'path') - count(plain, 'path')).toBeGreaterThanOrEqual(4 * 2);
    expect(inlay).not.toMatch(BROKEN);
  });

  it('날 띠(edgeBand)와 이음매 홈(notches)은 칼날 외곽선 안에 두 층으로 그린다', () => {
    const plain = draw({});
    const banded = draw({ edgeBand: { width: 0.2, color: '#eef0f2' } });
    expect(count(banded, 'path') - count(plain, 'path')).toBe(2);
    expect(banded).toContain('fill="#eef0f2"');
    const notched = draw({ notches: { count: 6 } });
    expect(count(notched, 'rect') - count(plain, 'rect')).toBe(2 * 6);
    expect(draw({ notches: { count: 99 } })).toBe(draw({ notches: { count: 12 } }));
    expect(notched).not.toMatch(BROKEN);
  });

  it('칼날 메달리온은 두 층에 원 네 개씩을 그리고, 위치와 크기를 칼날 안쪽으로 맞춘다', () => {
    const plain = draw({});
    const medal = draw({ medallion: { at: 0.5, size: 0.6, color: '#e8b830' } });
    expect(count(medal, 'circle') - count(plain, 'circle')).toBe(2 * 4);
    expect(medal).toContain('fill="#e8b830"');
    expect(draw({ medallion: { at: 3, size: 9, color: '#e8b830' } })).not.toMatch(BROKEN);
  });

  it('칼날 구멍(holes)은 구멍마다 테두리와 안쪽을 두 층에 그리고, 1~4개로 맞춘다', () => {
    const plain = draw({});
    const two = draw({ holes: 2 });
    expect(count(two, 'circle') - count(plain, 'circle')).toBe(2 * 2 * 2);
    expect(count(draw({ holes: 9 }), 'circle')).toBe(count(draw({ holes: 4 }), 'circle'));
    expect(two).not.toMatch(BROKEN);
  });

  it('권총 검(barrel)은 칼등을 따라 총열과 총구를 두 층에 그리고, 총열은 칼날의 6할을 넘지 않는다', () => {
    const plain = draw({});
    const gun = draw({ barrel: { length: 300, color: '#3a3532' } });
    expect(gun).toContain('#3a3532');
    // 총열 몸통 위 둥근 면을 나타내는 선 하나와 총구 하나 × 두 층
    expect(count(gun, 'polyline') - count(plain, 'polyline')).toBe(2);
    expect(count(gun, 'circle') - count(plain, 'circle')).toBe(2);
    expect(gun).not.toMatch(BROKEN);
    const muzzleY = (markup: string) =>
      Math.min(...[...markup.matchAll(/<circle cx="[^"]+" cy="([^"]+)"/g)].map((m) => Number(m[1])));
    expect(muzzleY(draw({ barrel: { length: 5000, color: '#3a3532' } }))).toBeGreaterThanOrEqual(-900 * 0.6 - 1);
  });
});

describe('BladeMark', () => {
  it('이름이 있으면 이미지, 없으면 장식이다', () => {
    expect(renderToStaticMarkup(<BladeMark label="Sword & Blade" />)).toMatch(
      /role="img"[^>]*aria-label="Sword &amp; Blade"/,
    );
    expect(renderToStaticMarkup(<BladeMark />)).toContain('aria-hidden="true"');
  });
});
