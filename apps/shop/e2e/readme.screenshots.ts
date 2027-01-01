// README에 넣을 스크린샷을 찍는 스크립트입니다(`pnpm --filter @snb/shop screenshots`). 검사가 아니라 그림을 만드는 용도입니다.
import { expect, type Page, test } from '@playwright/test';

/**
 * README 화면과 사이트 공유 그림 촬영 (pnpm --dir apps/shop screenshots, 먼저 pnpm build).
 * 결과: 저장소 루트의 docs/images/*.jpg와 public/og.jpg. 상품·주문·회원은 모두 브라우저 안 Mock 데이터(가상)입니다.
 * 평소 E2E에는 들어가지 않습니다(SCREENSHOTS=1일 때만 프로젝트가 생김).
 */
// 스크린샷을 저장할 폴더입니다(저장소의 docs/images).
const OUT = '../../docs/images';

// 화면을 찍어 JPEG로 저장하는 도우미입니다. 화면 전환이 끝나도록 잠깐 기다린 뒤 찍습니다.
async function shoot(page: Page, name: string, wait = 800, dir = OUT) {
  await page.waitForLoadState('networkidle', { timeout: 8_000 }).catch(() => {});
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(wait);
  await page.screenshot({ path: `${dir}/${name}.jpg`, type: 'jpeg', quality: 82 });
}

// 끝이 있는 애니메이션(등장·전환)이 모두 끝날 때까지 기다리는 도우미입니다.
// 고정 대기 대신 조건 대기라, 기기가 느려도 움직이는 도중의 흐린 화면이 찍히지 않습니다.
async function waitForMotion(page: Page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    const finite = document.getAnimations().filter((animation) => {
      const end = animation.effect?.getComputedTiming().endTime;
      // 무한 반복이나 스크롤에 묶인 애니메이션은 끝나지 않으므로 기다리지 않습니다.
      return animation.playState === 'running' && typeof end === 'number' && Number.isFinite(end);
    });
    await Promise.all(finite.map((animation) => animation.finished.catch(() => undefined)));
    // 마지막 프레임이 실제로 그려지도록 두 프레임을 더 기다립니다.
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
}

// 도검 하나를 장바구니에 담는 도우미입니다.
async function addToCart(page: Page, slug: string) {
  await page.goto(`/swords/${slug}`);
  await page.getByRole('button', { name: '장바구니에 담기' }).click();
  await expect(page.getByText(/장바구니에 담았습니다/)).toBeVisible();
}

// 사이트 공유 그림(1200×630): 첫 화면을 그대로 찍어, 로고·글꼴이 바뀌면 README 화면과 함께 새로 찍힙니다.
// 공유 미리보기용 그림(og.jpg)을 찍습니다.
test.describe('공유 그림', () => {
  test.use({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });

  test('검의 회랑 첫 화면(public/og.jpg)', async ({ page }) => {
    // 배포되는 파일이라, 오류 화면이 뜨면 찍지 않고 멈춰 기존 그림을 지킵니다.
    const response = await page.goto('/');
    expect(response?.ok(), `첫 화면 응답 ${response?.status()}`).toBe(true);
    await expect(page.getByRole('heading', { level: 1, name: '검의 회랑' })).toBeVisible();
    await shoot(page, 'og', 1500, 'public');
  });
});

// 데스크톱 크기의 화면들입니다.
test.describe('데스크톱', () => {
  test.use({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });

  // 화면마다 테스트를 나눕니다. 한 테스트에 네 화면을 몰면 제한 시간을 넘기고, 하나가 늦으면 나머지도 못 찍습니다.
  test('첫 화면 인트로', async ({ page }) => {
    // 첫 화면은 처음 온 손님이 보는 3D 검 인트로를 찍습니다(입장 쿠키를 지움).
    await page.context().clearCookies();
    await page.goto('/');
    await expect(page.getByRole('button', { name: '확대' })).toBeVisible({ timeout: 30_000 });
    await shoot(page, 'shop-home', 1500);
  });

  test('상세', async ({ page }) => {
    await page.goto('/swords/ssangsudo');
    await shoot(page, 'shop-detail', 1500);
  });

  test('비교', async ({ page }) => {
    await page.goto('/compare?a=ssangsudo&b=claymore&c=wakizashi');
    await expect(page.getByRole('table', { name: '고른 도검의 제원 비교' })).toBeVisible();
    // 나란히 놓은 그림과 그 아래 겹쳐 보기가 한 화면에 들어오게 내린다.
    await page.evaluate(() => window.scrollTo({ top: 420, behavior: 'instant' }));
    await shoot(page, 'shop-compare', 1500);
  });

  test('검 이야기', async ({ page }) => {
    await page.goto('/tales/dacian-falx');
    await shoot(page, 'shop-tale', 1500);
  });

  test('대장간', async ({ page }) => {
    await page.goto(
      `/forge?${new URLSearchParams({ shape: 'curved', length: '710', width: '32', curve: '20', thickness: '7', mark: 'hamon', guard: 'disc', grip: '250', wrap: 'diamond', dye: 'navy', pommel: 'cap', name: '달 그림자' })}`,
    );
    await expect(page.getByRole('img', { name: /^달 그림자/ })).toBeVisible();
    await shoot(page, 'shop-forge', 1500);
  });

  test('영어 상세', async ({ page }) => {
    await page.goto('/en/swords/ssangsudo');
    await shoot(page, 'shop-en-detail', 1500);
  });

  test('전설 금속 목록·칠지도 상세', async ({ page }) => {
    await page.goto('/?category=metal');
    await expect(page.getByRole('heading', { level: 1, name: '전설 금속' })).toBeVisible();
    await page.getByRole('list', { name: '전설 금속' }).scrollIntoViewIfNeeded();
    await shoot(page, 'shop-metals', 1500);
    await page.goto('/swords/chiljido');
    await shoot(page, 'shop-chiljido', 1500);
  });

  test('장바구니·주문서 오류·찜 목록·회원가입·어드민', async ({ page }) => {
    // 국내 출고와 영국 출고 상품을 함께 담습니다.
    await addToCart(page, 'ssangsudo');
    await addToCart(page, 'longsword');
    await page.goto('/cart');
    await shoot(page, 'shop-cart');

    await page.goto('/checkout');
    await page.getByRole('button', { name: /결제/ }).first().click();
    await expect(page.getByRole('alert').first()).toBeVisible();
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await shoot(page, 'shop-checkout-errors');

    for (const slug of ['ssangsudo', 'hwando', 'uchigatana', 'longsword']) {
      await page.goto(`/swords/${slug}`);
      await page.getByRole('button', { name: '찜하기' }).click();
      await page.waitForTimeout(300);
    }
    await page.goto('/wishlist');
    await expect(page.getByRole('heading', { level: 1, name: '찜 목록' })).toBeVisible();
    await shoot(page, 'shop-wishlist');

    await page.goto('/signup');
    await page.getByLabel(/^이름/).fill('홍길동');
    await page.getByLabel(/^이메일/).fill('demo@example.com');
    await shoot(page, 'shop-signup');
    await page
      .getByLabel(/^비밀번호/)
      .first()
      .fill('demo-pass-1234');
    const confirm = page.getByLabel(/비밀번호 확인/);
    if (await confirm.count()) await confirm.fill('demo-pass-1234');
    await page.getByRole('button', { name: /가입/ }).last().click();
    await page.waitForTimeout(1500);

    await page.goto('/admin/login');
    await page.getByRole('button', { name: '데모 계정으로 로그인' }).click();
    await expect(page.getByRole('heading', { level: 1, name: '대시보드' })).toBeVisible();
    // 기간별 매출 차트는 따로 내려받아 그리므로 다 그려진 뒤에 찍습니다.
    await expect(page.locator('[data-chart-ready]')).toBeVisible({ timeout: 20_000 });
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${OUT}/admin-dashboard.jpg`, type: 'jpeg', quality: 82 });
    await page.goto('/admin/users');
    await expect(page.getByRole('row').filter({ hasText: 'demo@example.com' })).toBeVisible();
    // 행이 보이자마자 찍으면 표가 나타나는 도중이라 흐리게 찍힙니다. 등장 애니메이션이 끝난 뒤 찍습니다.
    await waitForMotion(page);
    await page.screenshot({ path: `${OUT}/admin-users.jpg`, type: 'jpeg', quality: 82 });
    await page.goto('/admin/products/sw-001');
    await expect(page.getByRole('heading', { level: 1, name: /수정$/ })).toBeVisible();
    await expect(page.getByRole('textbox').first()).not.toHaveValue('');
    await page.screenshot({ path: `${OUT}/admin-product-edit.jpg`, type: 'jpeg', quality: 82 });
    // 같은 화면의 사진 칸입니다. 폴더에 넣은 상품 사진이 작은 그림으로 보이는 곳까지 내려서 찍습니다.
    const folderNote = page.getByText('폴더 사진 5장이 먼저 보입니다.');
    await folderNote.scrollIntoViewIfNeeded();
    const firstPhoto = page.getByRole('img', { name: '폴더 사진 1', exact: true });
    await expect.poll(() => firstPhoto.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    await page.screenshot({ path: `${OUT}/admin-product-photos.jpg`, type: 'jpeg', quality: 82 });
    // 상품 목록입니다. 사진이 있는 도검(쌍수도)은 작은 그림이 사진으로, 나머지는 부조로 보입니다.
    await page.goto('/admin/products');
    await expect(page.getByRole('link', { name: '환도 수정' })).toBeVisible();
    await waitForMotion(page);
    await page.screenshot({ path: `${OUT}/admin-products.jpg`, type: 'jpeg', quality: 82 });
  });
});

// 모바일 크기의 화면들입니다.
test.describe('모바일', () => {
  test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });

  test('영어 첫 화면·상세·전설 분류', async ({ page }) => {
    await page.goto('/en');
    await shoot(page, 'shop-en-mobile', 1500);
    await page.goto('/swords/ssangsudo');
    await shoot(page, 'shop-mobile-detail', 1500);
    await page.goto('/?category=legend');
    await page.getByLabel(/이름으로 찾기/).scrollIntoViewIfNeeded();
    await page.getByLabel(/이름으로 찾기/).evaluate((el) => {
      window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 60, behavior: 'instant' });
    });
    await shoot(page, 'shop-mobile-legend', 1200);
  });
});
