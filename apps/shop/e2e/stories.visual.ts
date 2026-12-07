// 스토리 시각 회귀 테스트: Storybook의 모든 스토리를 찍어 기준 이미지와 비교합니다.
import { expect, test } from '@playwright/test';
// Storybook이 만든 스토리 목록 파일(index.json)을 읽으려고 가져옵니다.
import { readFileSync } from 'node:fs';
import path from 'node:path';

/*
 * 시각 회귀(pnpm --filter @snb/shop visual): 쇼핑몰·어드민 Storybook의 모든 스토리를 기준 이미지와 비교합니다.
 * 빌드된 Storybook(public/storybook)의 index.json에서 스토리 목록을 읽고, 쇼핑몰 서버의 /storybook·/admin/storybook으로 엽니다.
 * 데스크톱 한 크기만 찍습니다(컴포넌트 단위라 화면 크기를 바꿔 볼 것이 적음).
 */

/** 빌드 결과물 index.json에서 스토리 id만 꺼냅니다. 모양이 다르면(Storybook을 올려 형식이 바뀜) 바로 실패합니다. */
// 빌드된 Storybook의 index.json에서 스토리 id 목록을 꺼냅니다.
function storiesOf(app: 'shop' | 'admin') {
  // pnpm --filter @snb/shop으로 돌리므로 작업 폴더는 apps/shop입니다.
  const file = path.resolve(process.cwd(), '..', app, 'public', 'storybook', 'index.json');
  const index: unknown = JSON.parse(readFileSync(file, 'utf8'));
  if (typeof index !== 'object' || index === null || !('entries' in index)) throw new Error(`${file}: entries 없음`);
  const { entries } = index;
  if (typeof entries !== 'object' || entries === null) throw new Error(`${file}: entries 모양이 다름`);
  return Object.values(entries).flatMap((entry: unknown) =>
    typeof entry === 'object' &&
    entry !== null &&
    'type' in entry &&
    entry.type === 'story' &&
    'id' in entry &&
    typeof entry.id === 'string'
      ? [entry.id]
      : [],
  );
}

// 날짜가 보이는 스토리가 매번 같게 찍히도록 고정할 시각입니다.
const FIXED_NOW = new Date('2026-11-27T12:00:00+09:00');

// 쇼핑몰과 어드민의 스토리를 차례로 돌며 테스트를 만듭니다.
for (const [app, base] of [
  ['shop', '/storybook'],
  ['admin', '/admin/storybook'],
] as const) {
  for (const id of storiesOf(app)) {
    test(`스토리: ${app} ${id}`, async ({ page }) => {
      await page.clock.setFixedTime(FIXED_NOW);
      await page.goto(`${base}/iframe.html?id=${id}&viewMode=story`);
      const root = page.locator('#storybook-root');
      await expect(root).not.toBeEmpty();
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      await expect(page).toHaveScreenshot(`${app}-${id}.png`);
    });
  }
}
