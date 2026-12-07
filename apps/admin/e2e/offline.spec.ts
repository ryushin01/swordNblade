// 어드민 오프라인 E2E: 사이트 밖 요청을 모두 끊고도 모든 화면이 내용과 함께 뜨는지 확인합니다.
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

/*
 * 오프라인 검사: 사이트 밖으로 나가는 요청을 모두 끊은 채 어드민의 모든 화면이 내용과 함께 뜨고 axe를 통과하는지 봅니다.
 * 자료는 브라우저 Mock API(MSW)와 시드 JSON, 일러스트는 코드(SVG)라 바깥 요청이 없어야 합니다.
 * 테스트용 빌드에는 .env가 없어 Sentry도 켜지지 않습니다. 운영 주소를 검사할 때(E2E_BASE_URL)는 그 주소만 열어 둡니다.
 */

async function expectNoA11yViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    // 1.12.0 디자인 개편: 사용자 지시로 레퍼런스(bencho.dev) 색을 그대로 쓰고 글자 대비는 검사하지 않습니다. 그 밖의 규칙은 그대로입니다.
    .disableRules(['color-contrast'])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
}

let blocked: string[] = [];

test.beforeEach(async ({ page, context, baseURL }) => {
  const allowed = new Set(['localhost', '127.0.0.1', new URL(baseURL ?? 'http://localhost').hostname]);
  blocked = [];
  await context.route(
    (url) => !allowed.has(url.hostname),
    (route) => {
      blocked.push(route.request().url());
      return route.abort('internetdisconnected');
    },
  );
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('__e2e_reset__')) {
      localStorage.clear();
      sessionStorage.setItem('__e2e_reset__', '1');
    }
  });
});

test.afterEach(() => {
  expect(blocked).toEqual([]);
});

test('오프라인: 데모 로그인 뒤 대시보드·상품·상품 수정이 내용과 함께 뜬다', async ({ page }) => {
  await page.goto('/admin/login');
  await expectNoA11yViolations(page);
  await page.getByRole('button', { name: '데모 계정으로 로그인' }).click();
  await expect(page.getByRole('heading', { level: 1, name: '대시보드' })).toBeVisible();
  await expect(page.getByText('374', { exact: true })).toBeVisible();
  await expect(page.getByRole('cell', { name: 'SNB-20261103-0002' })).toBeVisible();
  await expectNoA11yViolations(page);

  await page.goto('/admin/products');
  await expect(page.getByRole('heading', { level: 1, name: '상품' })).toBeVisible();
  await page.getByRole('link', { name: '환도 수정' }).click();
  await expect(page.getByRole('heading', { level: 1, name: '환도 수정' })).toBeVisible();
  await expect(page.getByRole('img', { name: /환도 일러스트 미리보기/ })).toBeVisible();
  await expectNoA11yViolations(page);
});

test('오프라인: 주문 목록이 내용과 함께 뜬다', async ({ page }) => {
  await page.goto('/admin/login');
  await page.getByRole('button', { name: '데모 계정으로 로그인' }).click();
  await expect(page.getByRole('heading', { level: 1, name: '대시보드' })).toBeVisible();
  await page.goto('/admin/orders');
  await expect(page.getByRole('heading', { level: 1, name: '주문' })).toBeVisible();
  await expect(page.getByRole('cell', { name: 'SNB-20261103-0002' })).toBeVisible();
  await expectNoA11yViolations(page);
});

test('오프라인: 상품 등록·찾기·회원·설정·없는 주소도 내용과 함께 뜬다', async ({ page }) => {
  await page.goto('/admin/login');
  await page.getByRole('button', { name: '데모 계정으로 로그인' }).click();
  await expect(page.getByRole('heading', { level: 1, name: '대시보드' })).toBeVisible();

  await page.goto('/admin/products/new');
  await expect(page.getByRole('heading', { level: 1, name: '상품 등록' })).toBeVisible();
  await expect(page.getByRole('img', { name: /일러스트 미리보기/ })).toBeVisible();
  await expectNoA11yViolations(page);

  await page.goto('/admin/products');
  await page.getByLabel('이름으로 찾기').fill('미스릴');
  await expect(page.getByRole('status').filter({ hasText: /^5점$/ })).toBeVisible();
  await expect(page.getByRole('link', { name: '미스릴 장검 수정' })).toBeVisible();
  await expectNoA11yViolations(page);

  await page.goto('/admin/users');
  await expect(page.getByRole('heading', { level: 1, name: '회원' })).toBeVisible();
  await expect(page.getByRole('region', { name: '회원 목록 표' })).toBeVisible();
  await expectNoA11yViolations(page);

  await page.goto('/admin/settings');
  await expect(page.getByRole('heading', { level: 1, name: '관세·환율 설정' })).toBeVisible();
  await expect(page.getByLabel('대한민국 관세율(%)')).not.toHaveValue('');
  await expectNoA11yViolations(page);

  await page.goto('/admin/no-such-page');
  await expect(page.getByRole('heading', { level: 1, name: '페이지를 찾을 수 없습니다' })).toBeVisible();
  await expectNoA11yViolations(page);
});

/*
 * 서비스 워커를 쓸 수 없는 브라우저(쿠키 차단으로 등록이 거부되는 경우 등)에서도 화면이 비지 않아야 합니다.
 * Mock API는 같은 핸들러를 페이지 안에서 돌려 답합니다(@snb/mocks/browser의 InPageFetch).
 */
test.describe('서비스 워커 없이', () => {
  test.use({ serviceWorkers: 'block' });

  test('오프라인: 페이지 안 Mock API로 로그인하고 대시보드·상품 수정·주문·설정을 본다', async ({ page }) => {
    await page.goto('/admin/login');
    await page.getByRole('button', { name: '데모 계정으로 로그인' }).click();
    await expect(page.getByRole('heading', { level: 1, name: '대시보드' })).toBeVisible();
    await expect(page.getByText('374', { exact: true })).toBeVisible();
    await expect(page.getByText('통계를 불러오지 못했습니다.')).toHaveCount(0);

    await page.goto('/admin/products/sw-002');
    await expect(page.getByRole('heading', { level: 1, name: '환도 수정' })).toBeVisible();
    await page.getByLabel('가격(원)').fill('3500000');
    await page.getByRole('button', { name: '변경 저장' }).click();
    await expect(page.getByText('상품을 저장했습니다.')).toBeVisible();

    await page.goto('/admin/orders');
    await expect(page.getByRole('cell', { name: 'SNB-20261103-0002' })).toBeVisible();
    await page.goto('/admin/settings');
    await expect(page.getByLabel('대한민국 관세율(%)')).not.toHaveValue('');
    await expectNoA11yViolations(page);
  });
});
