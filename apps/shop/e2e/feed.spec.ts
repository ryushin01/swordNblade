import { expect, test } from '@playwright/test';

test('RSS 피드: 한국어·영어 피드가 RSS 2.0으로 열린다', async ({ request }) => {
  const ko = await request.get('/feed.xml');
  expect(ko.status()).toBe(200);
  expect(ko.headers()['content-type']).toContain('application/rss+xml');
  const koXml = await ko.text();
  expect(koXml).toContain('<rss version="2.0"');
  expect(koXml).toContain('<language>ko</language>');
  expect(koXml.match(/<item>/g)?.length ?? 0).toBeGreaterThan(5);
  expect(koXml).toContain('snb-swords-seed-');

  const en = await request.get('/en/feed.xml');
  expect(en.status()).toBe(200);
  const enXml = await en.text();
  expect(enXml).toContain('<language>en</language>');
  expect(enXml).toContain('/en/swords/');
});

test('RSS 자동 발견: 머리에 언어에 맞는 피드 링크가 있다', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('head link[rel="alternate"][type="application/rss+xml"]')).toHaveAttribute(
    'href',
    /\/feed\.xml$/,
  );
  await page.goto('/en');
  await expect(page.locator('head link[rel="alternate"][type="application/rss+xml"]')).toHaveAttribute(
    'href',
    /\/en\/feed\.xml$/,
  );
});
