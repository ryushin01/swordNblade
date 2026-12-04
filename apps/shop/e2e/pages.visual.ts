import { expect, type Page, test } from '@playwright/test';

import { resetStorageEachTest, waitForPageTransition } from './support';

/*
 * 시각 회귀(pnpm --filter @snb/shop visual): 주요 화면을 데스크톱·모바일, 한국어·영어로 기준 이미지(__screenshots__)와 비교합니다.
 * 기준 이미지는 Linux(CI와 같은 Playwright 공식 Docker 이미지)에서만 만듭니다. 화면 글꼴이 운영체제 글꼴이라 macOS와 다르게 그려집니다.
 * 움직임은 멈춥니다: 동작 줄이기(reducedMotion, SSGOI 전환과 부조 스크롤 연출이 꺼짐) + toHaveScreenshot의 animations: 'disabled'.
 * 할인 기간처럼 오늘 날짜에 따라 바뀌는 표시는 브라우저 시계를 고정합니다.
 */

resetStorageEachTest();

export const FIXED_NOW = new Date('2026-11-27T12:00:00+09:00');

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(FIXED_NOW);
});

/** 화면 전환이 끝나고, 제목과 글꼴이 다 그려진 뒤에 찍습니다. */
async function settle(page: Page) {
  await waitForPageTransition(page);
  await expect(page).toHaveTitle(/\S/);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
}

const SCREENS: { name: string; path: string; heading: string }[] = [
  { name: 'home-ko', path: '/', heading: '검의 회랑' },
  { name: 'home-metal-ko', path: '/?category=metal', heading: '전설 금속' },
  { name: 'sword-ko', path: '/swords/ssangsudo', heading: '쌍수도' },
  { name: 'compare-ko', path: '/compare?a=ssangsudo&b=wakizashi', heading: '도검 비교' },
  { name: 'timeline-ko', path: '/timeline', heading: '도검 연표' },
  { name: 'cart-empty-ko', path: '/cart', heading: '장바구니' },
  { name: 'login-ko', path: '/login', heading: '로그인' },
  { name: 'not-found-ko', path: '/no-such-page', heading: '이 자리에는 아무것도 새겨져 있지 않습니다' },
  { name: 'home-en', path: '/en', heading: 'The Hall of Blades' },
  { name: 'sword-en', path: '/en/swords/uchigatana', heading: 'Uchigatana' },
  { name: 'timeline-en', path: '/en/timeline', heading: 'Sword timeline' },
  { name: 'signup-en', path: '/en/signup', heading: 'Sign up' },
];

test.describe('인트로', () => {
  // 입장 쿠키 없이 처음 온 손님으로 엽니다.
  test.use({ storageState: { cookies: [], origins: [] } });

  test('화면: home-intro-ko', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('button', { name: '확대' })).toBeVisible({ timeout: 30_000 });
    await settle(page);
    // WebGL 그림은 GPU·드라이버마다 조금씩 달라 캔버스를 감추고, 검은 바탕 위 글자·버튼 배치만 비교합니다.
    await page.addStyleTag({ content: 'canvas { visibility: hidden; }' });
    await expect(page).toHaveScreenshot('home-intro-ko.png');
  });
});

for (const screen of SCREENS) {
  test(`화면: ${screen.name}`, async ({ page }) => {
    await page.goto(screen.path);
    const heading = page.getByRole('heading', { level: 1, name: screen.heading });
    await expect(heading).toBeVisible();
    await settle(page);
    await heading.scrollIntoViewIfNeeded();
    await expect(page).toHaveScreenshot(`${screen.name}.png`);
  });
}

test('화면: admin-dashboard', async ({ page }) => {
  await page.goto('/admin/login');
  await page.getByRole('button', { name: '데모 계정으로 로그인' }).click();
  await expect(page.getByRole('heading', { level: 1, name: '대시보드' })).toBeVisible();
  await expect(page.getByText('374', { exact: true })).toBeVisible();
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await expect(page).toHaveScreenshot('admin-dashboard.png');
});

test('화면: admin-products', async ({ page }) => {
  await page.goto('/admin/login');
  await page.getByRole('button', { name: '데모 계정으로 로그인' }).click();
  await expect(page.getByRole('heading', { level: 1, name: '대시보드' })).toBeVisible();
  await page.goto('/admin/products');
  await expect(page.getByRole('link', { name: '환도 수정' })).toBeVisible();
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await expect(page).toHaveScreenshot('admin-products.png');
});
