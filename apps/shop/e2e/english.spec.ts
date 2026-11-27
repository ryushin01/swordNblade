import { expect, test } from '@playwright/test';

import {
  expectNoA11yViolations,
  expectNoHorizontalOverflow,
  resetStorageEachTest,
  waitForPageTransition,
} from './support';

resetStorageEachTest();

test('영어 화면: /en에서 영어로 보이고 lang이 en이다', async ({ page }) => {
  await page.goto('/en');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { level: 1, name: 'The Wall of Blades' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Excalibur.*₩12,000,000/ })).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: '1–24 of 374 swords' })).toBeVisible();
  await expectNoA11yViolations(page);
  await expectNoHorizontalOverflow(page);
});

test('언어 전환: 주소와 검색 조건을 그대로 두고 언어만 바꾼다', async ({ page }) => {
  await page.goto('/?category=legend');
  // 좁은 화면 머리글에는 언어 링크가 없으므로 모든 화면에 있는 바닥글의 것을 씁니다.
  const languages = page.getByRole('navigation', { name: '언어' }).last();
  await expect(languages.getByRole('link', { name: '한국어' })).toHaveAttribute('aria-current', 'true');
  // 서버 HTML의 링크는 검색 조건 없이 언어만 바꾸고, hydrate 뒤에 검색 조건이 붙습니다.
  const english = languages.getByRole('link', { name: 'English' });
  await expect(english).toHaveAttribute('href', /category=legend/);
  await english.click();
  await expect(page).toHaveURL(/\/en\?category=legend$/);
  await waitForPageTransition(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Myth & Legend' })).toBeVisible();

  const korean = page.getByRole('navigation', { name: 'Language' }).last().getByRole('link', { name: '한국어' });
  await expect(korean).toHaveAttribute('href', /category=legend/);
  await korean.click();
  await expect(page).toHaveURL(/\/\?category=legend$/);
  await waitForPageTransition(page);
  await expect(page.getByRole('heading', { level: 1, name: '신화·전설' })).toBeVisible();
});

test('영어 상세와 구매 흐름: 번역된 이야기, 영어 관세 안내, 영어 오류 안내', async ({ page }) => {
  await page.goto('/en/swords/ssangsudo');
  await expect(page.getByRole('heading', { level: 1, name: 'Ssangsudo' })).toBeVisible();
  await expect(page.getByText('Permit required')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Stories told' }).getByText(/Muyedobotongji/)).toBeVisible();
  await expectNoA11yViolations(page);
  await expectNoHorizontalOverflow(page);

  await page.getByRole('button', { name: 'Add to cart' }).click();
  await expect(page.getByText('Added 1 × Ssangsudo to your cart.')).toBeVisible();

  await page.goto('/en/cart');
  await page.getByLabel('Ship to').selectOption('US');
  await expect(page.getByText('South Korea → United States')).toBeVisible();
  await expect(page.getByText(/Assumes no de minimis exemption/)).toBeVisible();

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
  await page.goto('/en/swords/ssangsudo');
  const en = await page.locator('link[rel="alternate"][hreflang="en"]').getAttribute('href');
  const ko = await page.locator('link[rel="alternate"][hreflang="ko"]').getAttribute('href');
  expect(en).toMatch(/^https:\/\/.+\/en\/swords\/ssangsudo$/);
  expect(ko).toMatch(/^https:\/\/.+\/swords\/ssangsudo$/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', en!);
});
