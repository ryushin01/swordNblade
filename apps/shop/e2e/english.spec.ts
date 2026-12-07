// Playwright의 테스트·단언 함수입니다.
import { expect, test } from '@playwright/test';

// 공통 도우미입니다.
import {
  expectNoA11yViolations,
  expectNoHorizontalOverflow,
  resetStorageEachTest,
  waitForPageTransition,
} from './support';

// 테스트마다 저장소를 비우고 시작합니다.
resetStorageEachTest();

test('영어 화면: /en에서 영어로 보이고 lang이 en이다', async ({ page }) => {
  // 영어 첫 화면: 문서 언어, 제목, 가격 표기(₩), 결과 수 문구가 영어인지 봅니다.
  await page.goto('/en');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { level: 1, name: 'The Hall of Blades' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Excalibur.*₩12,000,000/ })).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: '1–24 of 374 swords' })).toBeVisible();
  // 접근성과 가로 넘침도 함께 확인합니다.
  await expectNoA11yViolations(page);
  await expectNoHorizontalOverflow(page);
});

test('언어 전환: 주소와 검색 조건을 그대로 두고 언어만 바꾼다', async ({ page }) => {
  // 분류를 고른 채로 언어를 바꿔 봅니다.
  await page.goto('/?category=legend');
  // 좁은 화면 머리글에는 언어 링크가 없으므로 모든 화면에 있는 바닥글의 것을 씁니다.
  const languages = page.getByRole('navigation', { name: '언어' }).last();
  await expect(languages.getByRole('link', { name: '한국어' })).toHaveAttribute('aria-current', 'true');
  // 서버 HTML의 링크는 검색 조건 없이 언어만 바꾸고, hydrate 뒤에 검색 조건이 붙습니다.
  const english = languages.getByRole('link', { name: 'English' });
  await expect(english).toHaveAttribute('href', /category=legend/);
  // 영어로 바꾸면 주소에 /en이 붙고 조건(category=legend)은 그대로입니다.
  await english.click();
  await expect(page).toHaveURL(/\/en\?category=legend$/);
  await waitForPageTransition(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Myth & Legend' })).toBeVisible();

  // 다시 한국어로 돌아와도 조건이 유지됩니다.
  const korean = page.getByRole('navigation', { name: 'Language' }).last().getByRole('link', { name: '한국어' });
  await expect(korean).toHaveAttribute('href', /category=legend/);
  await korean.click();
  await expect(page).toHaveURL(/\/\?category=legend$/);
  await waitForPageTransition(page);
  await expect(page.getByRole('heading', { level: 1, name: '신화·전설' })).toBeVisible();
});

test('영어 상세와 구매 흐름: 번역된 이야기, 영어 관세 안내, 영어 오류 안내', async ({ page }) => {
  // 영어 상세: 이름·허가 안내·이야기가 영어로 보입니다.
  await page.goto('/en/swords/ssangsudo');
  await expect(page.getByRole('heading', { level: 1, name: 'Ssangsudo' })).toBeVisible();
  await expect(page.getByText('Permit required')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Stories told' }).getByText(/Muyedobotongji/)).toBeVisible();
  await expectNoA11yViolations(page);
  await expectNoHorizontalOverflow(page);

  // 담기 알림, 장바구니의 배송 국가와 관세 안내도 영어입니다.
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await expect(page.getByText('Added 1 × Ssangsudo to your cart.')).toBeVisible();

  await page.goto('/en/cart');
  await page.getByLabel('Ship to').selectOption('US');
  await expect(page.getByText('South Korea → United States')).toBeVisible();
  await expect(page.getByText(/Assumes no de minimis exemption/)).toBeVisible();

  // 주문서를 빈 채로 제출하면 오류 요약과 칸별 안내가 영어로 뜹니다.
  await page.getByRole('link', { name: 'Go to checkout' }).click();
  await expect(page).toHaveURL(/\/en\/checkout$/);
  await page.getByRole('button', { name: 'Pay now' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Please check your details.' })).toBeFocused();
  await expect(page.getByRole('link', { name: /Recipient: Enter the recipient’s name\./ })).toBeVisible();
  await expectNoA11yViolations(page);
});

test('영어 404와 검색', async ({ page }) => {
  // 신화·전설 114점과 분류 이름이 Legendary Metals인 전설 금속 35점에, 출전이 「The Legend of Zelda」인 마스터 소드 등 2점이 더해집니다.
  await page.goto('/en/no-such-page');
  await expect(page.getByRole('heading', { level: 1, name: 'Nothing is carved in this spot' })).toBeVisible();
  await page.goto('/en?q=legend');
  await expect(page.getByRole('status').filter({ hasText: '1–24 of 151 results for “legend”' })).toBeVisible();
});

test('언어별 대체 주소(hreflang)를 절대 주소로 알린다', async ({ page }) => {
  // 문서 머리의 hreflang 링크를 읽습니다.
  await page.goto('/en/swords/ssangsudo');
  const en = await page.locator('link[rel="alternate"][hreflang="en"]').getAttribute('href');
  const ko = await page.locator('link[rel="alternate"][hreflang="ko"]').getAttribute('href');
  // 두 언어의 주소가 https로 시작하는 절대 주소이고, canonical은 지금 언어(영어)의 주소입니다.
  expect(en).toMatch(/^https:\/\/.+\/en\/swords\/ssangsudo$/);
  expect(ko).toMatch(/^https:\/\/.+\/swords\/ssangsudo$/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', en!);
});
