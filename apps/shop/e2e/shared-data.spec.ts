// 쇼핑몰과 어드민이 같은 Mock 데이터(localStorage)를 함께 쓰는지 확인하는 E2E 테스트입니다. 한쪽에서 바꾼 값이 다른 쪽에 보여야 합니다.
import { expect, type Page, test } from '@playwright/test';

// 공통 도우미입니다.
import { resetStorageEachTest } from './support';

// 어드민 로그인 화면에서 데모 계정으로 로그인하는 도우미입니다.
async function loginAdmin(page: Page) {
  await page.goto('/admin/login');
  await page.getByRole('button', { name: '데모 계정으로 로그인' }).click();
  await expect(page.getByRole('heading', { level: 1, name: '대시보드' })).toBeVisible();
}

/**
 * 어드민은 쇼핑몰 주소의 /admin 아래에서 열려 같은 Mock 데이터를 씁니다.
 * 어드민에서 바꾼 내용이 쇼핑몰에, 쇼핑몰 주문이 어드민에 보이는지 확인합니다.
 */
// 테스트마다 저장소를 비우고 시작합니다.
resetStorageEachTest();
test.beforeEach(async ({ page }) => {
  await loginAdmin(page);
});

// 어드민 → 쇼핑몰: 가격 변경입니다.
test('어드민에서 바꾼 가격이 쇼핑몰에 보인다', async ({ page }) => {
  await page.goto('/admin/products/sw-002');
  await expect(page.getByRole('heading', { level: 1, name: '환도 수정' })).toBeVisible();
  await page.getByLabel('가격(원)').fill('3500000');
  await page.getByRole('button', { name: '변경 저장' }).click();
  await expect(page.getByText('상품을 저장했습니다.')).toBeVisible();

  await page.getByRole('link', { name: '쇼핑몰 보기' }).click();
  await expect(page.getByRole('heading', { level: 1, name: '검의 회랑' })).toBeVisible();
  await expect(page.getByRole('link', { name: /환도.*3,500,000원/ })).toBeVisible();
});

// 어드민 → 쇼핑몰: 할인 설정이 상세와 주문 금액 모두에 반영되는지 봅니다.
test('어드민에서 정한 할인이 쇼핑몰 상세와 주문 금액에 반영된다', async ({ page }) => {
  await page.goto('/admin/products/sw-010');
  await expect(page.getByRole('heading', { level: 1, name: '글라디우스 수정' })).toBeVisible();
  await page.getByLabel('할인율(%)').fill('25');
  await page.getByRole('button', { name: '변경 저장' }).click();
  await expect(page.getByText('상품을 저장했습니다.')).toBeVisible();

  await page.goto('/swords/gladius');
  const buy = page.getByRole('region', { name: '구매', exact: true });
  await expect(buy).toContainText('1,350,000원');
  await expect(buy).toContainText('25% 할인');
  await page.getByRole('button', { name: '장바구니에 담기' }).click();
  await page.goto('/checkout');
  await page.getByLabel(/^받는 분/).fill('할인확인');
  await page.getByLabel(/^이메일/).fill('sale@example.com');
  await page.getByLabel(/^연락처/).fill('010-0000-0000');
  await page.getByLabel(/^우편번호/).fill('03000');
  await page.getByLabel(/^주소/).fill('서울특별시 종로구 가상로 1');
  await page.getByRole('radio', { name: /계좌이체/ }).check();
  await page.getByRole('checkbox', { name: /허가를 받았거나/ }).check();
  await page.getByRole('button', { name: '결제하기' }).click();
  await expect(page).toHaveURL(/\/orders\/SNB-/);
  // 주문 금액은 Mock 서버가 주문 시각의 할인가로 다시 계산합니다.
  await expect(page.getByRole('region', { name: '주문 내역' }).getByRole('listitem')).toContainText(
    '정가 1,800,000원 할인가 1,350,000원',
  );
});

// 쇼핑몰 → 어드민: 주문이 어드민 목록에 보입니다.
test('쇼핑몰 주문이 어드민 주문 목록에 보인다', async ({ page }) => {
  await page.goto('/swords/gladius');
  await page.getByRole('button', { name: '장바구니에 담기' }).click();
  await page.goto('/checkout');
  await page.getByLabel(/^받는 분/).fill('공유확인');
  await page.getByLabel(/^이메일/).fill('share@example.com');
  await page.getByLabel(/^연락처/).fill('010-0000-0000');
  await page.getByLabel(/^우편번호/).fill('03000');
  await page.getByLabel(/^주소/).fill('서울특별시 종로구 가상로 1');
  await page.getByRole('radio', { name: /계좌이체/ }).check();
  await page.getByRole('checkbox', { name: /허가를 받았거나/ }).check();
  await page.getByRole('button', { name: '결제하기' }).click();
  await expect(page).toHaveURL(/\/orders\/SNB-/);

  await page.getByRole('link', { name: '관리자 화면 보기' }).click();
  await expect(page.getByRole('heading', { level: 1, name: '대시보드' })).toBeVisible();
  await expect(page.getByRole('cell', { name: '공유확인' })).toBeVisible();
});

// 어드민 → 쇼핑몰: 이야기 추가입니다.
test('어드민에서 덧붙인 이야기가 쇼핑몰 상세에 보인다', async ({ page }) => {
  await page.goto('/admin/products/sw-010');
  await expect(page.getByRole('heading', { level: 1, name: '글라디우스 수정' })).toBeVisible();
  await page.getByRole('button', { name: '이야기 추가', exact: true }).click();
  await page.getByLabel('이야기 2: 때', { exact: true }).fill('오늘');
  await page.getByLabel('이야기 2: 내용', { exact: true }).fill('공방에서 새로 벼린 한 자루');
  await page.getByRole('button', { name: '변경 저장' }).click();
  await expect(page.getByText('상품을 저장했습니다.')).toBeVisible();

  await page.goto('/swords/gladius');
  await expect(
    page.getByRole('region', { name: '전해지는 이야기' }).getByText('공방에서 새로 벼린 한 자루'),
  ).toBeVisible();
});

// 어드민 → 쇼핑몰: 영어 번역 수정과 비우기입니다.
test('어드민에서 고친 영어 글이 영어 화면에 보이고, 비우면 한국어 원문이 보인다', async ({ page }) => {
  await page.goto('/admin/products/sw-008');
  await expect(page.getByRole('heading', { level: 1, name: '롱소드 수정' })).toBeVisible();
  await page.getByLabel('영어 한 줄 소개').fill('A reforged longsword from the admin.');
  await page.getByRole('button', { name: '변경 저장' }).click();
  await expect(page.getByText('상품을 저장했습니다.')).toBeVisible();
  await page.goto('/en/swords/longsword');
  await expect(page.getByText('A reforged longsword from the admin.')).toBeVisible();

  await page.goto('/admin/products/sw-008');
  for (const label of ['영어 시대', '영어 소재', '영어 한 줄 소개']) await page.getByLabel(label).fill('');
  await page.getByLabel('영어 설명').fill('');
  while (await page.getByRole('button', { name: /영어 이야기 \d+ 지우기/ }).count()) {
    await page
      .getByRole('button', { name: /영어 이야기 \d+ 지우기/ })
      .first()
      .click();
  }
  await page.getByRole('button', { name: '변경 저장' }).click();
  await expect(page.getByText('상품을 저장했습니다.')).toBeVisible();
  await page.goto('/en/swords/longsword');
  await expect(page.getByRole('heading', { level: 1, name: 'Longsword' })).toBeVisible();
  await expect(page.getByText('한 손 반, 두 손으로도 쥐는 중세 유럽의 십자형 검.')).toBeVisible();
});

// 2×2 크기의 붉은 PNG
// 올릴 사진으로 쓸 아주 작은 PNG입니다.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8z8DAwMDAxMDAwMDAAAANHQEDK+mmyAAAAABJRU5ErkJggg==',
  'base64',
);

// 어드민 → 쇼핑몰: 사진 올리기와 대체 텍스트입니다.
test('어드민에서 올린 사진이 쇼핑몰 상세 갤러리에 부조 대신 대체 텍스트와 함께 보인다', async ({ page }) => {
  await page.goto('/admin/products/sw-004');
  await expect(page.getByRole('heading', { level: 1, name: '우치가타나 수정' })).toBeVisible();
  await page.locator('input[type="file"]').setInputFiles({ name: 'katana.png', mimeType: 'image/png', buffer: PNG });
  await page.getByLabel('사진 1: 대체 텍스트', { exact: true }).fill('칼날을 따라 흐르는 하몬 무늬를 가까이 찍은 사진');
  await page.getByRole('button', { name: '변경 저장' }).click();
  await expect(page.getByText('상품을 저장했습니다.')).toBeVisible();

  await page.goto('/swords/uchigatana');
  const gallery = page.getByRole('region', { name: '이미지' });
  // 사진이 있으면 부조 다섯 시점 대신 사진만 보입니다.
  await expect(gallery.getByText('1 / 1: 사진 1')).toBeVisible();
  await expect(gallery.getByRole('button', { name: /^이미지 \d/ })).toHaveCount(1);
  const photo = gallery.getByRole('img', { name: '칼날을 따라 흐르는 하몬 무늬를 가까이 찍은 사진' });
  await expect(photo).toBeVisible();
  // Mock API(서비스 워커)가 실제 이미지를 돌려줬는지 확인합니다.
  await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
});

// 쇼핑몰 → 어드민: 가입한 회원이 어드민 회원 목록에 보입니다.
test('쇼핑몰에서 가입한 회원이 어드민 회원 목록에 보인다', async ({ page }) => {
  await page.goto('/signup');
  await page.getByLabel(/^이름/).fill('김가상');
  await page.getByLabel(/^이메일/).fill('admin-view@example.com');
  await page.getByLabel(/^비밀번호 \(/).fill('sword1234');
  await page.getByLabel(/^비밀번호 확인/).fill('sword1234');
  await page.getByRole('button', { name: '가입하기' }).click();
  await expect(page).toHaveURL(/\/account$/);

  await page.goto('/admin/users');
  await expect(page.getByRole('heading', { level: 1, name: '회원' })).toBeVisible();
  await expect(page.getByRole('cell', { name: 'admin-view@example.com' })).toBeVisible();
});
