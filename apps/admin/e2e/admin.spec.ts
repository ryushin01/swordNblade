// 어드민의 핵심 흐름(로그인·대시보드·상품·주문·설정)을 실제 브라우저로 확인하는 E2E 테스트입니다.
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

async function expectNoA11yViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    // 1.12.0 디자인 개편: 사용자 지시로 레퍼런스(bencho.dev) 색을 그대로 쓰고 글자 대비는 검사하지 않습니다. 그 밖의 규칙은 그대로입니다.
    .disableRules(['color-contrast'])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
}

async function loginAdmin(page: Page) {
  await page.goto('/admin/login');
  await page.getByRole('button', { name: '데모 계정으로 로그인' }).click();
  await expect(page.getByRole('heading', { level: 1, name: '대시보드' })).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('__e2e_reset__')) {
      localStorage.clear();
      sessionStorage.setItem('__e2e_reset__', '1');
    }
  });
  await loginAdmin(page);
});

test('대시보드: 통계와 최근 주문을 보여 준다', async ({ page }) => {
  await page.goto('/admin/');
  await expect(page.getByRole('heading', { level: 1, name: '대시보드' })).toBeVisible();
  await expect(page.getByText('374', { exact: true })).toBeVisible();
  await expect(page.getByRole('cell', { name: 'SNB-20261103-0002' })).toBeVisible();
  await expectNoA11yViolations(page);
});

test('대시보드: 기간별 매출을 차트와 표로 보여 주고, 일별·월별을 바꾼다', async ({ page }) => {
  await page.goto('/admin/');
  // 차트는 따로 내려받아 그립니다. 다 그려지면 그림에 표시가 붙습니다.
  const chart = page.getByRole('img', { name: /월별\(최근 6개월\) 상품 매출 막대 차트/ });
  await expect(chart).toHaveAttribute('data-chart-ready', '', { timeout: 20_000 });
  // 같은 값을 표로도 볼 수 있습니다(시드 주문: 10월 4,500,000원, 11월 6,800,000원).
  await page.getByText('기간별 매출을 표로 보기').click();
  await expect(page.getByRole('row', { name: /2026-10.*1건.*4,500,000원/ })).toBeVisible();
  await expect(page.getByRole('row', { name: /2026-11.*1건.*6,800,000원/ })).toBeVisible();
  await expectNoA11yViolations(page);

  // 일별로 바꾸면 그림의 이름과 표가 최근 14일로 바뀝니다.
  await page.getByText('일별(최근 14일)').click();
  await expect(page.getByRole('img', { name: /일별\(최근 14일\) 상품 매출 막대 차트/ })).toBeVisible();
  await expect(page.getByRole('table').filter({ hasText: '주문 수' }).getByRole('row')).toHaveCount(15);
  await expectNoA11yViolations(page);
});

test('상품: 가격을 바꿔 저장하면 목록에 반영된다', async ({ page }) => {
  await page.goto('/admin/products');
  await expect(page.getByRole('heading', { level: 1, name: '상품' })).toBeVisible();
  await expectNoA11yViolations(page);

  await page.getByRole('link', { name: '환도 수정' }).click();
  await expect(page.getByRole('heading', { level: 1, name: '환도 수정' })).toBeVisible();
  await expect(page.getByRole('img', { name: /환도 일러스트 미리보기/ })).toBeVisible();
  await expectNoA11yViolations(page);

  const price = page.getByLabel('가격(원)');
  await price.fill('3500000');
  await page.getByRole('button', { name: '변경 저장' }).click();
  await expect(page.getByText('상품을 저장했습니다.')).toBeVisible();

  await page.goto('/admin/products');
  await expect(page.getByRole('row', { name: /환도/ })).toContainText('3,500,000원');
});

test('상품 할인: 기간을 잘못 고르면 고칠 방법을 알리고, 맞게 고치면 목록에 할인가를 보여 준다', async ({ page }) => {
  await page.goto('/admin/products/sw-002');
  await expect(page.getByRole('heading', { level: 1, name: '환도 수정' })).toBeVisible();
  await page.getByLabel('시작일').fill('2027-02-01');
  await page.getByRole('button', { name: '변경 저장' }).click();
  await expect(page.getByText('할인 기간을 정했다면 할인율도 입력해 주세요.', { exact: false })).toBeVisible();
  await expect(page.getByLabel('할인율(%)')).toBeFocused();

  await page.getByLabel('할인율(%)').fill('20');
  await page.getByLabel('종료일').fill('2027-01-31');
  await page.getByRole('button', { name: '변경 저장' }).click();
  await expect(page.getByText('종료일을 시작일과 같거나 그 뒤의 날짜로 골라 주세요.')).toBeVisible();

  await page.getByLabel('시작일').fill('');
  await page.getByLabel('종료일').fill('2999-12-31');
  await expect(page.getByRole('status').filter({ hasText: '판매가 2,560,000원' })).toContainText('지금 할인 중');
  // 고치면 오류 문구가 사라집니다. 사라지는 애니메이션 중에는 글자가 흐려 명도 대비 검사에 걸리므로 다 사라진 뒤 검사합니다.
  await expect(page.getByText('종료일을 시작일과 같거나 그 뒤의 날짜로 골라 주세요.')).toBeHidden();
  // 오류 문구가 사라지며 칸이 올라가 마우스 아래에 다른 버튼이 오면 그 버튼의 hover 색까지 검사하게 되므로, 마우스를 제목으로 옮깁니다.
  await page.getByRole('heading', { level: 1, name: '환도 수정' }).hover();
  await expectNoA11yViolations(page);
  await page.getByRole('button', { name: '변경 저장' }).click();
  await expect(page.getByText('상품을 저장했습니다.')).toBeVisible();

  await page.goto('/admin/products');
  const row = page.getByRole('row', { name: /환도/ });
  await expect(row).toContainText('2,560,000원');
  await expect(row).toContainText('20% 할인');
});

test('상품: 필수 칸을 비우면 저장하지 않고 안내한다', async ({ page }) => {
  await page.goto('/admin/products/new');
  await expect(page.getByRole('heading', { level: 1, name: '상품 등록' })).toBeVisible();
  await page.getByRole('button', { name: '상품 등록' }).click();
  await expect(page.getByText('이름을 입력해 주세요.').first()).toBeVisible();
  await expect(page.getByLabel('이름', { exact: true })).toBeFocused();
});

test('주문: 전체 주문을 CSV 파일로 내려받는다', async ({ page }) => {
  await page.goto('/admin/orders');
  await expect(page.getByRole('cell', { name: 'SNB-20261103-0002' })).toBeVisible();
  // 서버 없이 브라우저가 파일을 만듭니다. 보안 헤더(CSP)에 막히지 않고 내려받기가 시작돼야 합니다.
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'CSV 내려받기' }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^swordnblade-orders-\d{8}\.csv$/);
  await expect(page.getByText(/주문 \d+건을 CSV 파일로 내려받았습니다\./)).toBeVisible();
  await expectNoA11yViolations(page);
});

test('주문: 상태를 바꾼다', async ({ page }) => {
  await page.goto('/admin/orders');
  await expect(page.getByRole('heading', { level: 1, name: '주문' })).toBeVisible();
  await expectNoA11yViolations(page);

  await page.getByLabel('SNB-20261103-0002 주문 상태').click();
  // 화면에 보이는 드롭다운 항목을 누릅니다(접근성용 숨은 listbox와 구분).
  await page.locator('.ant-select-dropdown').getByText('출고 준비', { exact: true }).click();
  await expect(page.getByText('주문 상태를 바꿨습니다.')).toBeVisible();
  await expect(
    page
      .getByRole('row', { name: /SNB-20261103-0002/ })
      .getByText('출고 준비')
      .first(),
  ).toBeVisible();

  // 주문을 펼치면 누가 언제 어떤 상태로 바꿨는지 이력이 보입니다.
  await page
    .getByRole('row', { name: /SNB-20261103-0002/ })
    .getByRole('button')
    .first()
    .click();
  await expect(page.getByRole('listitem').filter({ hasText: /출고 준비 · 어드민/ })).toBeVisible();
  await expectNoA11yViolations(page);
});

test('설정: 관세율을 바꿔 저장한다', async ({ page }) => {
  await page.goto('/admin/settings');
  await expect(page.getByRole('heading', { level: 1, name: '관세·환율 설정' })).toBeVisible();
  await expectNoA11yViolations(page);

  await page.getByLabel('대한민국 관세율(%)').fill('6.5');
  await page.getByRole('button', { name: '설정 저장' }).click();
  await expect(page.getByText('관세·환율 설정을 저장했습니다.')).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('대한민국 관세율(%)')).toHaveValue('6.5');
});

test('상품: 칼날 무늬·술·전해지는 이야기를 고쳐 저장한다', async ({ page }) => {
  await page.goto('/admin/products/sw-002');
  await expect(page.getByRole('heading', { level: 1, name: '환도 수정' })).toBeVisible();

  await page.getByRole('checkbox', { name: '하몬(물결 무늬)' }).check();
  await page.getByRole('button', { name: '술 색 없애기' }).click();
  await expect(page.getByRole('button', { name: '술 색 없애기' })).toHaveCount(0);

  await page.getByRole('button', { name: '이야기 추가', exact: true }).click();
  await page.getByLabel('이야기 3: 때', { exact: true }).fill('오늘');
  await page.getByLabel('이야기 3: 내용', { exact: true }).fill('어드민에서 덧붙인 이야기');
  await expectNoA11yViolations(page);

  await page.getByRole('button', { name: '변경 저장' }).click();
  await expect(page.getByText('상품을 저장했습니다.')).toBeVisible();

  await page.reload();
  await expect(page.getByRole('checkbox', { name: '하몬(물결 무늬)' })).toBeChecked();
  await expect(page.getByLabel('이야기 3: 내용', { exact: true })).toHaveValue('어드민에서 덧붙인 이야기');
  await expect(page.getByRole('button', { name: '술 색 없애기' })).toHaveCount(0);
});

test('상품 사진: 폴더 사진을 알려 주고, 파일 고르기는 버튼으로만 보인다', async ({ page }) => {
  await page.goto('/admin/products/sw-001');
  await expect(page.getByRole('heading', { level: 1, name: '쌍수도 수정' })).toBeVisible();
  // 저장소 폴더에 넣은 사진 다섯 장을 알려 주고 작은 그림으로 보여 줍니다.
  await expect(page.getByText('폴더 사진 5장이 먼저 보입니다.')).toBeVisible();
  const first = page.getByRole('img', { name: '폴더 사진 1', exact: true });
  await expect(first).toBeVisible();
  await expect.poll(() => first.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  // 실제 파일 입력은 숨기고 '사진 올리기' 버튼이 대신 엽니다(입력이 그대로 보이면 조작부가 둘로 겹칩니다).
  await expect(page.getByRole('button', { name: '사진 올리기' })).toBeVisible();
  await expect(page.locator('input[type="file"]')).toBeHidden();
});

test('상품: 이름으로 찾으면 목록과 개수가 바뀐다', async ({ page }) => {
  await page.goto('/admin/products');
  await expect(page.getByRole('link', { name: '환도 수정' })).toBeVisible();
  await page.getByLabel('이름으로 찾기').fill('Excalibur');
  // 신화·전설의 엑스칼리버와 Fate 시리즈의 두 자루(Excalibur (Fate), Excalibur (Fate/Prototype))가 나옵니다.
  await expect(page.getByRole('status').filter({ hasText: '3점' })).toBeVisible();
  await expect(page.getByRole('link', { name: '엑스칼리버 수정' })).toBeVisible();
  await expect(page.getByRole('link', { name: '약속된 승리의 검(엑스칼리버) 수정' })).toBeVisible();
  await expect(page.getByRole('link', { name: '환도 수정' })).toHaveCount(0);
  await expectNoA11yViolations(page);
});

test('로그인: 로그인하지 않으면 어드민을 볼 수 없고, 틀린 비밀번호는 알린다', async ({ page }) => {
  await page.getByRole('button', { name: '로그아웃' }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);
  await page.goto('/admin/orders');
  await expect(page).toHaveURL(/\/admin\/login$/);
  await expect(page.getByRole('heading', { level: 1, name: '어드민 로그인' })).toBeVisible();
  await expectNoA11yViolations(page);

  await page.getByLabel('이메일').fill('admin@example.com');
  await page.getByLabel('비밀번호').fill('wrong');
  await page.getByRole('button', { name: '로그인', exact: true }).click();
  await expect(page.getByRole('alert').filter({ hasText: '이메일 또는 비밀번호가 맞지 않습니다.' })).toBeVisible();
});

test('상품 삭제: 확인 말풍선을 연 상태도 axe를 통과하고, 그대로 두면 목록에 남는다', async ({ page }) => {
  await page.goto('/admin/products');
  await page.getByRole('button', { name: '환도 삭제' }).click();
  await expect(page.getByText('환도을(를) 삭제할까요?')).toBeVisible();
  await expectNoA11yViolations(page);
  await page.getByRole('button', { name: '취소' }).click();
  await expect(page.getByText('환도을(를) 삭제할까요?')).toBeHidden();
  await expect(page.getByRole('link', { name: '환도 수정' })).toBeVisible();
});
