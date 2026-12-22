// Playwright의 테스트·단언 함수입니다.
import { expect, test } from '@playwright/test';

test('RSS 피드: 한국어·영어 피드가 RSS 2.0으로 열린다', async ({ request }) => {
  // 화면 없이 피드 주소에 직접 요청합니다.
  const ko = await request.get('/feed.xml');
  expect(ko.status()).toBe(200);
  // 응답 형식이 RSS이고, 내용에 RSS 2.0 표식·언어·글(item)이 들어 있는지 봅니다.
  expect(ko.headers()['content-type']).toContain('application/rss+xml');
  const koXml = await ko.text();
  expect(koXml).toContain('<rss version="2.0"');
  expect(koXml).toContain('<language>ko</language>');
  expect(koXml.match(/<item>/g)?.length ?? 0).toBeGreaterThan(5);
  // 최신 릴리스 소식이 들어 있어야 합니다. 피드는 최근 30개만 실으므로 도검 추가 소식은 릴리스가 쌓이면
  // 밀려날 수 있습니다. 도검 소식을 묶는 규칙은 단위 테스트(feed.test.ts)가 고정 자료로 검사합니다.
  expect(koXml).toContain('snb-release-');

  // 영어 피드도 같은 방식으로 확인합니다. 자기 주소(atom:link)가 /en 피드인지 봅니다.
  const en = await request.get('/en/feed.xml');
  expect(en.status()).toBe(200);
  const enXml = await en.text();
  expect(enXml).toContain('<language>en</language>');
  expect(enXml).toContain('/en/feed.xml');
});

test('RSS 자동 발견: 머리에 언어에 맞는 피드 링크가 있다', async ({ page }) => {
  // 문서 머리에 RSS 리더가 피드를 자동으로 찾는 링크가 언어에 맞게 있는지 봅니다.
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
