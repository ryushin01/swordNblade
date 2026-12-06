import { expect, test } from '@playwright/test';

import { gotoHydrated, resetStorageEachTest } from './support';

resetStorageEachTest();

// CI처럼 느린 환경에서는 화면이 먼저 보이고 동작(하이드레이션)이 늦게 붙습니다.
// CPU를 느리게 만들어 그 상황을 만들고, 동작이 붙은 뒤에 조작하면 결과가 맞는지 봅니다(Chromium만 지원).
test.beforeEach(async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'CPU 감속은 Chromium(CDP)에서만 됩니다.');
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 12 });
});

test('CPU가 느려 동작이 늦게 붙어도 메뉴 서랍이 열린다', async ({ page }) => {
  await gotoHydrated(page, '/');
  await page.getByRole('banner').getByRole('button', { name: '메뉴 열기' }).click();
  await expect(page.getByRole('dialog').getByRole('navigation', { name: '쇼핑몰 메뉴' })).toBeVisible();
});

test('CPU가 느려 동작이 늦게 붙어도 고른 수량대로 장바구니에 담긴다', async ({ page }) => {
  await gotoHydrated(page, '/swords/hwando');
  await page.getByLabel('수량').selectOption('2');
  await page.getByRole('button', { name: '장바구니에 담기' }).click();
  await expect(page.getByText('환도 2점을 장바구니에 담았습니다.')).toBeVisible();
});
