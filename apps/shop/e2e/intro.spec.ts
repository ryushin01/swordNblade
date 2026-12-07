// 첫 화면 인트로(3D 검) 흐름을 실제 브라우저로 확인하는 E2E 테스트입니다.
import { expect, test } from '@playwright/test';

// 접근성 검사 도우미입니다.
import { expectNoA11yViolations } from './support';

// 입장 쿠키 없이 처음 온 손님으로 엽니다(playwright.config.ts는 기본으로 입장한 상태).
// 입장 쿠키가 없는 새 브라우저 상태로 시작합니다(쿠키가 있으면 서버가 인트로를 건너뜁니다).
test.use({ storageState: { cookies: [], origins: [] } });

// 처음 온 사람의 흐름: 인트로만 보이고, 입장 버튼을 누르면 목록으로 바뀝니다.
test('인트로: 처음 오면 3D 검만 보이고, 쇼핑몰 입장하기를 누르면 검의 회랑으로 들어간다', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: /^Sword & Blade/ })).toBeVisible();
  // 누르지 않아도 3D 무대가 열립니다.
  await expect(page.getByRole('button', { name: '확대' })).toBeVisible({ timeout: 30_000 });
  // 인트로 아래로 목록이 이어지지 않습니다.
  await expect(page.getByRole('heading', { name: '검의 회랑' })).toHaveCount(0);
  await expectNoA11yViolations(page);

  await page.getByRole('button', { name: '쇼핑몰 입장하기' }).click();
  const title = page.getByRole('heading', { level: 1, name: '검의 회랑' });
  await expect(title).toBeFocused();
  await expect(page.getByRole('button', { name: '쇼핑몰 입장하기' })).toHaveCount(0);

  // 이번 세션에 입장했으므로 다시 와도 인트로 없이 목록부터 보입니다.
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: '검의 회랑' })).toBeVisible();
  await expect(page.getByRole('button', { name: '쇼핑몰 입장하기' })).toHaveCount(0);
});

// 조건이 붙은 주소로 오면 인트로 없이 목록부터 보여야 합니다.
test('인트로: 분류·찾기 주소로 바로 오면 인트로 없이 목록부터 보인다', async ({ page }) => {
  await page.goto('/?category=metal');
  await expect(page.getByRole('heading', { level: 1, name: '전설 금속' })).toBeVisible();
  await expect(page.getByRole('button', { name: '쇼핑몰 입장하기' })).toHaveCount(0);
});

// 영어 화면의 인트로 문구를 확인합니다.
test('인트로: 영어 화면', async ({ page }) => {
  await page.goto('/en');
  await page.getByRole('button', { name: 'Enter the shop' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'The Hall of Blades' })).toBeFocused();
});
