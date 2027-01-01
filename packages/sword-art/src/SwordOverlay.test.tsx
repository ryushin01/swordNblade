// 겹쳐 보기 그림이 모든 시드 도검에서 깨지지 않고, 눈금자와 같은 범위를 쓰는지 검사합니다.
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { SEED_SWORDS } from '@snb/mocks';

import { overlayFrame, SwordOverlay } from './SwordOverlay';

const items = SEED_SWORDS.map(({ slug, art }) => ({ key: slug, art, color: '#112b46' }));

describe('SwordOverlay', () => {
  it('모든 시드 도검을 틀린 숫자 없이 겹쳐 그리고 이름을 붙인다', () => {
    for (const item of items) {
      const markup = renderToStaticMarkup(<SwordOverlay items={[item]} label="겹친 윤곽" />);
      expect(markup, item.key).toMatch(/^<svg[^>]*role="img"[^>]*aria-label="겹친 윤곽"/);
      expect(markup, item.key).not.toMatch(/NaN|Infinity|undefined/);
    }
  }, 60_000);

  it('범위는 가장 긴 칼끝과 가장 긴 손잡이를 모두 담는다', () => {
    const arts = items.map(({ art }) => art);
    const { start, end } = overlayFrame(arts);
    expect(end).toBeGreaterThan(Math.max(...arts.map(({ blade }) => blade.length)));
    expect(start).toBeLessThan(-Math.max(...arts.map(({ grip }) => grip.length)));
  });

  it('같은 화면에 겹쳐도 도검마다 필터와 자르기 틀의 id가 다르다', () => {
    const markup = renderToStaticMarkup(<SwordOverlay items={items.slice(0, 3)} label="셋" />);
    const ids = [...markup.matchAll(/ id="([^"]+)"/g)].map(([, id]) => id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
