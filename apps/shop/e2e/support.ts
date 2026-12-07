// axe: 화면의 접근성 문제를 자동으로 찾아 주는 도구입니다.
import AxeBuilder from '@axe-core/playwright';
// Playwright: 실제 브라우저를 조종해 화면 흐름을 검사하는 E2E 테스트 도구입니다.
import { expect, type Page, test } from '@playwright/test';

/**
 * 테스트마다 깨끗한 Mock DB, 장바구니, 로그인 상태로 시작합니다(탭마다 첫 이동에서 한 번 비움).
 */
export function resetStorageEachTest() {
  test.beforeEach(async ({ page }) => {
    // addInitScript: 페이지의 코드가 실행되기 "전에" 브라우저 안에서 돌릴 코드를 등록합니다.
    await page.addInitScript(() => {
      // sessionStorage의 표시로 "이 탭에서 이미 비웠는지"를 기억해, 이동할 때마다 비우지 않게 합니다.
      if (!sessionStorage.getItem('__e2e_reset__')) {
        localStorage.clear();
        sessionStorage.setItem('__e2e_reset__', '1');
      }
    });
  });
}

/**
 * 화면 전환(React <ViewTransition>, 브라우저 View Transitions API)이 끝날 때까지 기다립니다.
 * 전환 중에는 옛 화면과 새 화면의 사진이 겹치고 투명도가 바뀌므로, 접근성 검사나 스크롤 위치 확인은 그 뒤에 합니다.
 */
export async function waitForPageTransition(page: Page) {
  // 화면 경계는 언제나 하나입니다(옛 화면은 사진으로만 남고 DOM에서는 바로 지워짐).
  await expect(page.locator('[data-route]')).toHaveCount(1);
  // 전환의 사진들은 ::view-transition-… 가상 요소에서 움직입니다. 그 애니메이션이 하나도 남지 않으면 끝난 것입니다.
  // 스크롤에 묶인 CSS 애니메이션(상세의 부조 연출 등)은 가상 요소가 아니라 세지 않습니다.
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .every((a) => !(a.effect instanceof KeyframeEffect && a.effect.pseudoElement?.startsWith('::view-transition'))),
  );
}

/**
 * 화면에 동작이 붙을 때(하이드레이션)까지 기다립니다. 쇼핑몰이 하이드레이션을 마치면 `<html data-hydrated>`를 답니다.
 * 그 전에 누르거나 고르면 클릭이 무시되거나 문서를 새로 받고, 하이드레이션이 고른 값을 처음 값으로 되돌립니다(CI에서만 가끔 실패하던 원인).
 */
export async function waitForHydration(page: Page) {
  await expect(page.locator('html[data-hydrated]')).toHaveCount(1, { timeout: 15_000 });
}

/**
 * 주소로 이동한 뒤 하이드레이션까지 기다립니다.
 */
export async function gotoHydrated(page: Page, path: string) {
  await page.goto(path);
  await waitForHydration(page);
}

/**
 * 지금 화면에 접근성 위반(WCAG 2.2 AA 기준)이 없는지 axe로 검사합니다.
 */
export async function expectNoA11yViolations(page: Page) {
  await waitForPageTransition(page);
  // 화면 전환 직후에는 문서 제목이 잠시 비어 있어 document-title로 잘못 잡히므로 제목이 채워진 뒤에 검사합니다.
  await expect(page).toHaveTitle(/\S/);
  const results = await new AxeBuilder({ page })
    // 검사할 기준(WCAG 2.0~2.2의 A·AA)을 고릅니다.
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  // 위반이 있으면 "규칙 이름: 문제 요소"가 그대로 보이도록 글자로 바꿔 빈 배열과 비교합니다.
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
}

/**
 * 화면이 가로로 넘치지 않는지(모바일에서 옆으로 밀리지 않는지) 봅니다.
 */
export async function expectNoHorizontalOverflow(page: Page) {
  // page.evaluate: 브라우저 안에서 함수를 실행하고 결과를 받아 옵니다. 문서 전체 폭과 보이는 폭의 차이를 잽니다.
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

/**
 * 어드민이 상품 값을 바꾼 상황을 만듭니다(브라우저 안 Mock API로 어드민 로그인 뒤 PUT).
 * Mock API(서비스 워커)는 화면의 첫 API 요청 때 켜지므로, 켜지기 전에 보내면 Next 서버가 404 HTML로 답합니다.
 * 화면처럼 Mock API가 JSON으로 답할 때까지 기다린 뒤 보냅니다(부하가 클 때 가끔 실패하던 것).
 */
export async function updateSwordAsAdmin(page: Page, slug: string, patch: Record<string, unknown>) {
  // expect.poll: 조건이 맞을 때까지 되풀이해 확인합니다.
  await expect
    .poll(
      () => page.evaluate(async (slug) => (await fetch(`/api/swords/${slug}`)).headers.get('content-type') ?? '', slug),
      { timeout: 15_000 },
    )
    .toContain('application/json');
  // 브라우저 안에서 어드민으로 로그인해 토큰을 받고, 도검을 읽어 바꿀 값(patch)을 덮어 저장합니다.
  await page.evaluate(
    async ({ slug, patch }) => {
      const login = await fetch('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({ email: 'admin@example.com', password: 'demo1234' }),
      });
      const { token } = (await login.json()) as { token: string };
      const sword = (await (await fetch(`/api/swords/${slug}`)).json()) as { id: string };
      const response = await fetch(`/api/swords/${sword.id}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...sword, ...patch }),
      });
      if (!response.ok) throw new Error(`상품을 바꾸지 못했습니다: ${response.status}`);
    },
    { slug, patch },
  );
}

/**
 * 주문서 칸을 모두 맞게 채웁니다. 허가 안내가 있으면 확인합니다.
 */
export async function fillCheckout(page: Page) {
  // 칸은 레이블 글자로 찾습니다. 사용자가 보는 이름 그대로 찾는 것이 Testing Library·Playwright의 원칙입니다.
  await page.getByLabel(/^받는 분/).fill('김가상');
  await page.getByLabel(/^이메일/).fill('buyer@example.com');
  await page.getByLabel(/^연락처/).fill('010-0000-0000');
  await page.getByLabel(/^우편번호/).fill('03000');
  await page.getByLabel(/^주소/).fill('서울특별시 종로구 가상로 1');
  await page.getByRole('radio', { name: /신용카드/ }).check();
  // 소지 허가 확인란은 있을 때만 체크합니다.
  const permit = page.getByRole('checkbox', { name: /허가를 받았거나/ });
  if (await permit.count()) await permit.check();
}
