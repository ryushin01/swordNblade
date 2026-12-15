// Playwright의 테스트·단언 함수입니다.
import { expect, test } from '@playwright/test';

// 공통 도우미입니다.
import { gotoHydrated, resetStorageEachTest } from './support';

// 테스트마다 저장소를 비우고 시작합니다.
resetStorageEachTest();

// CI처럼 느린 환경에서는 화면이 먼저 보이고 동작(하이드레이션)이 늦게 붙습니다.
// CPU를 느리게 만들어 그 상황을 만들고, 동작이 붙은 뒤에 조작하면 결과가 맞는지 봅니다(Chromium만 지원).
test.beforeEach(async ({ page, browserName }) => {
  // CPU 감속은 크롬 개발자 도구 프로토콜(CDP) 기능이라 Firefox·WebKit에는 없으므로, 그 밖의 브라우저에서는 건너뜁니다.
  test.skip(browserName !== 'chromium', 'CPU 감속은 Chromium(CDP)에서만 됩니다.');
  // 크롬 개발자 도구 프로토콜(CDP)로 CPU를 12배 느리게 만듭니다.
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 12 });
});

test('CPU가 느려 동작이 늦게 붙어도 메뉴 서랍이 열린다', async ({ page }) => {
  // 하이드레이션까지 기다린 뒤 메뉴를 엽니다.
  await gotoHydrated(page, '/');
  await page.getByRole('banner').getByRole('button', { name: '메뉴 열기' }).click();
  await expect(page.getByRole('dialog').getByRole('navigation', { name: '쇼핑몰 메뉴' })).toBeVisible();
});

test('CPU가 느려 동작이 늦게 붙어도 고른 수량대로 장바구니에 담긴다', async ({ page }) => {
  // 수량을 2로 고르고 담으면, 고른 값이 되돌아가지 않고 2점이 담겨야 합니다.
  await gotoHydrated(page, '/swords/hwando');
  await page.getByLabel('수량').selectOption('2');
  await page.getByRole('button', { name: '장바구니에 담기' }).click();
  await expect(page.getByText('환도 2점을 장바구니에 담았습니다.')).toBeVisible();
});
