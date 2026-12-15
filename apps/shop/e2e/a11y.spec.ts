// Playwright의 테스트·단언 함수입니다.
import { expect, test } from '@playwright/test';

// 공통 도우미입니다.
import { expectNoA11yViolations, gotoHydrated, resetStorageEachTest } from './support';

// 테스트마다 저장소를 비우고 시작합니다.
resetStorageEachTest();

// 접근성: 목록에서 항목을 지워도 키보드 초점을 잃지 않는지 봅니다.
test('장바구니 줄을 지우면 다음 줄의 삭제 버튼으로, 모두 지우면 빈 장바구니 안내로 초점이 간다', async ({
  page,
  isMobile,
}) => {
  // 모바일 프로젝트(Pixel 7)는 터치 기기라 실제 키보드가 없고 Tab 초점 이동이 데스크톱과 달라 이 검사를 건너뜁니다. 데스크톱 프로젝트에서는 늘 돕니다.
  test.skip(isMobile, '키보드 검사는 데스크톱에서만');
  await page.goto('/');
  // 장바구니에 두 줄을 미리 넣어 둡니다(zustand persist가 저장하는 모양 그대로).
  await page.evaluate(() =>
    localStorage.setItem(
      'snb-cart-v1',
      JSON.stringify({
        state: {
          lines: [
            { swordId: 'sw-001', quantity: 1 },
            { swordId: 'sw-002', quantity: 1 },
          ],
          destination: 'KR',
        },
        version: 0,
      }),
    ),
  );
  await page.goto('/cart');
  // 첫 줄의 삭제 버튼에 초점을 두고 Enter로 지웁니다.
  await page.getByRole('button', { name: /^삭제\s*:\s*쌍수도$/ }).focus();
  await page.keyboard.press('Enter');
  // 다음 줄의 삭제 버튼으로 초점이 가고, 마저 지우면 빈 장바구니 안내로 갑니다.
  await expect(page.getByRole('button', { name: /^삭제\s*:\s*환도$/ })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByText('장바구니가 비어 있습니다.')).toBeFocused();
});

test('찜을 빼면 다음 칸의 빼기 버튼으로, 모두 빼면 빈 찜 목록 안내로 초점이 간다', async ({ page, isMobile }) => {
  // 모바일 프로젝트(Pixel 7)는 터치 기기라 실제 키보드가 없고 Tab 초점 이동이 데스크톱과 달라 이 검사를 건너뜁니다. 데스크톱 프로젝트에서는 늘 돕니다.
  test.skip(isMobile, '키보드 검사는 데스크톱에서만');
  await page.goto('/');
  // 찜 두 개를 미리 넣어 두고 같은 방식으로 확인합니다.
  await page.evaluate(() =>
    localStorage.setItem('snb-wishlist-v1', JSON.stringify({ state: { ids: ['sw-001', 'sw-002'] }, version: 0 })),
  );
  await page.goto('/wishlist');
  await page.getByRole('button', { name: '쌍수도 찜 해제' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: '환도 찜 해제' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByText('아직 찜한 도검이 없습니다.')).toBeFocused();
});

test('찜 목록을 가격순으로 정렬하고, 정렬 고르기를 연 화면도 axe를 통과한다', async ({ page }) => {
  await page.goto('/');
  // 쌍수도(17,600,000원)를 먼저, 환도(3,200,000원)를 나중에 찜해 둡니다.
  await page.evaluate(() =>
    localStorage.setItem('snb-wishlist-v1', JSON.stringify({ state: { ids: ['sw-001', 'sw-002'] }, version: 0 })),
  );
  await page.goto('/wishlist');
  const names = () => page.getByRole('list', { name: '찜 목록' }).getByRole('button', { name: /찜 해제$/ });
  // 처음에는 찜한 순서입니다.
  await expect(names().first()).toHaveAccessibleName('쌍수도 찜 해제');
  await page.getByRole('combobox', { name: '정렬' }).selectOption({ label: '가격 낮은 순' });
  await expect(names().first()).toHaveAccessibleName('환도 찜 해제');
  await page.getByRole('combobox', { name: '정렬' }).selectOption({ label: '찜한 순' });
  await expect(names().first()).toHaveAccessibleName('쌍수도 찜 해제');
  await expectNoA11yViolations(page);
});

test('404 화면은 제목으로 다른 화면과 구분된다', async ({ page }) => {
  // 404 화면의 제목이 한국어·영어 모두 다른 화면과 구분되는지 봅니다.
  await page.goto('/no-such-page');
  await expect(page).toHaveTitle('이 자리에는 아무것도 새겨져 있지 않습니다 · Sword & Blade');
  await page.goto('/en/no-such-page');
  await expect(page).toHaveTitle('Nothing is carved in this spot · Sword & Blade');
});

test('시드에 없는 도검 주소(서버 HTML이 빈 화면)는 검색 엔진이 색인하지 않는다', async ({ request }) => {
  // request는 화면 없이 HTTP 요청만 보내는 도구입니다. 서버가 준 HTML 글자를 직접 봅니다.
  const missing = await (await request.get('/swords/no-such-sword')).text();
  // 시드에 없는 도검은 noindex가 있고, 시드 도검은 없어야 합니다.
  expect(missing).toMatch(/<meta name="robots" content="noindex"/);
  const seed = await (await request.get('/swords/ssangsudo')).text();
  expect(seed).not.toMatch(/<meta name="robots"/);
});

test('보안 헤더가 쇼핑몰·어드민·Storybook 응답에 한 번씩 붙고, Storybook은 같은 출처 iframe으로 열린다', async ({
  page,
  request,
}) => {
  // 여러 주소의 응답 헤더를 차례로 확인합니다. expect의 두 번째 인자(path)는 실패했을 때 어느 주소인지 알려 줍니다.
  for (const path of ['/', '/swords/ssangsudo', '/en/cart', '/admin', '/admin/login', '/storybook/index.html']) {
    const headers = (await request.get(path)).headers();
    expect(headers['x-content-type-options'], path).toBe('nosniff');
    // 쇼핑몰이 /admin을 어드민 앱으로 넘길 때 두 앱의 헤더가 겹치면 'SAMEORIGIN, SAMEORIGIN'이 됩니다.
    expect(headers['x-frame-options'], path).toBe('SAMEORIGIN');
    expect(headers['referrer-policy'], path).toBe('strict-origin-when-cross-origin');
    expect(headers['content-security-policy'], path).toBe(
      "frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none'",
    );
    expect(headers['permissions-policy'], path).toContain('camera=()');
  }
  // Storybook이 같은 출처의 iframe 안에서 실제로 그려지는지 봅니다(frame-ancestors 'self'가 막지 않는지).
  await page.goto('/storybook/index.html');
  await expect(page.frameLocator('#storybook-preview-iframe').locator('#storybook-root')).not.toBeEmpty({
    timeout: 30_000,
  });
});

test('메뉴 서랍: 연 상태도 axe를 통과하고, Escape로 닫으면 연 버튼으로 초점이 돌아온다(한국어·영어)', async ({
  page,
}) => {
  // 한국어·영어 두 화면에서 같은 흐름을 확인합니다.
  for (const [path, open, nav] of [
    ['/', '메뉴 열기', '쇼핑몰 메뉴'],
    ['/en', 'Open menu', 'Shop menu'],
  ] as const) {
    await gotoHydrated(page, path);
    // 머리글(banner)의 메뉴 버튼을 눌러 서랍을 열고, 열린 상태로 axe 검사를 합니다.
    const trigger = page.getByRole('banner').getByRole('button', { name: open });
    await trigger.click();
    await expect(page.getByRole('dialog').getByRole('navigation', { name: nav })).toBeVisible();
    await expectNoA11yViolations(page);
    // Escape로 닫으면 서랍이 사라지고 초점이 메뉴 버튼으로 돌아옵니다.
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(trigger).toBeFocused();
  }
});

test('찾기 결과가 없을 때와 장바구니 수량을 바꾼 뒤에도 axe를 통과한다', async ({ page }) => {
  // 결과가 없는 화면도 접근성 검사를 통과해야 합니다.
  await page.goto('/?q=없는도검이름');
  await expect(page.getByText('‘없는도검이름’에 맞는 도검이 없습니다. 다른 이름으로 찾아보세요.')).toBeVisible();
  await expectNoA11yViolations(page);

  // 장바구니에 담고 수량을 바꾼 뒤의 화면도 검사합니다.
  await page.goto('/swords/hwando');
  await page.getByRole('button', { name: '장바구니에 담기' }).click();
  await expect(page.getByText('환도 1점을 장바구니에 담았습니다.')).toBeVisible();
  await page.goto('/cart');
  await page.getByLabel('환도 수량').selectOption('2');
  await expect(page.getByLabel('환도 수량')).toHaveValue('2');
  await expectNoA11yViolations(page);
});
