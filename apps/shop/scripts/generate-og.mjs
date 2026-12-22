/**
 * 도검별 공유 이미지(1200×630 JPG)를 public/og/swords/에 만듭니다.
 * 부조 그림은 SVG 필터를 쓰므로 실제 브라우저로 그려 저장합니다. 시드 도검이 바뀌면 다시 돌립니다.
 * 상품 사진을 쓰는 도검(쌍수도)은 갤러리의 첫 사진을 넣습니다.
 *
 * 프로덕션 서버를 띄운 뒤 실행합니다: node scripts/generate-og.mjs http://localhost:3101
 * 새로 더한 도검만 만들려면 `--missing`을 붙입니다(이미 있는 이미지는 건너뜀).
 * 한 점만 다시 만들려면 `--only=<slug>`를 붙입니다(예: --only=ssangsudo).
 */
// chromium: Playwright가 조종하는 실제 브라우저입니다. 화면을 그려 사진으로 저장하는 데 씁니다.
import { chromium } from '@playwright/test';
// 파일이 있는지 확인하는 Node 함수입니다.
import { existsSync } from 'node:fs';

// 명령줄 인자 가운데 --로 시작하지 않는 첫 값이 서버 주소입니다. 없으면 E2E가 쓰는 3101 포트를 씁니다.
const base = process.argv.slice(2).find((arg) => !arg.startsWith('--')) ?? 'http://localhost:3101';
const onlyMissing = process.argv.includes('--missing');
// --only=<slug>가 있으면 그 도검만 만듭니다.
const only = process.argv.find((arg) => arg.startsWith('--only='))?.slice('--only='.length);
// 상세 갤러리의 큰 그림입니다. 부조면 SVG, 상품 사진이면 <img>입니다.
const FIGURE = 'main .relief-stage :is(svg[role="img"], img)';
// 사이트맵에서 도검 주소(/swords/<slug>)를 모두 찾아 slug만 모읍니다. matchAll은 정규식에 맞는 곳을 모두 돌려줍니다.
const sitemap = await (await fetch(`${base}/sitemap.xml`)).text();
const slugs = [...sitemap.matchAll(/<loc>[^<]*?\/swords\/([^<]+)<\/loc>/g)].map((match) => match[1]);
// 한국어·영어 주소에 같은 slug가 두 번 나오므로 Set으로 중복을 없애고, --missing이면 이미지가 없는 것만 남깁니다.
const unique = [...new Set(slugs)]
  .filter((slug) => !onlyMissing || !existsSync(`public/og/swords/${slug}.jpg`))
  .filter((slug) => !only || slug === only);

// 브라우저를 켜고, 공유 이미지 크기(1200×630)의 창을 엽니다.
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });

for (const slug of unique) {
  // 도검 상세를 열고 큰 그림이 그려질 때까지 기다립니다. 사진이면 다 받아 올 때까지 더 기다립니다.
  await page.goto(`${base}/swords/${slug}`);
  await page.locator(FIGURE).first().waitFor();
  await page.waitForFunction((selector) => {
    const figure = document.querySelector(selector);
    return !(figure instanceof HTMLImageElement) || (figure.complete && figure.naturalWidth > 0);
  }, FIGURE);
  // 여기부터는 브라우저 안에서 실행되는 코드입니다. 화면의 부조와 이름을 가져와 공유 이미지용 배치로 다시 놓습니다.
  await page.evaluate((selector) => {
    const svg = document.querySelector(selector);
    const name = document.querySelector('main h1')?.textContent ?? '';
    const english = document.querySelector('main h1 + p, main [lang="en"]')?.textContent ?? '';
    svg.removeAttribute('class');
    // 사진은 비율을 지킨 채 칸 안에 맞춥니다(SVG에는 영향 없음).
    svg.style.cssText = 'width:600px;height:600px;flex:none;object-fit:contain';
    // 화면 전체를 덮는 판을 만들어 왼쪽에 부조, 오른쪽에 로고·이름·영문 이름을 놓습니다.
    // 바탕은 목록의 상품 칸과 같은 연한 회색(--wall-sunk #ebebeb), 글자는 본문색(--ink #111)입니다.
    const wrap = document.createElement('div');
    wrap.style.cssText =
      'position:fixed;inset:0;z-index:9999;display:flex;align-items:center;gap:32px;padding:0 64px;background:#ebebeb;color:#111';
    const text = document.createElement('div');
    text.style.cssText = 'display:grid;gap:16px;min-width:0';
    text.innerHTML = '<p style="font-size:22px;letter-spacing:.2em">SWORD &amp; BLADE</p>';
    const title = document.createElement('p');
    title.style.cssText = 'font-size:72px;line-height:1.15;word-break:keep-all';
    title.textContent = name;
    const sub = document.createElement('p');
    sub.style.cssText = 'font-size:24px;letter-spacing:.12em;text-transform:uppercase;opacity:.7';
    sub.textContent = english;
    text.append(title, sub);
    wrap.append(svg, text);
    document.body.append(wrap);
  }, FIGURE);
  // 그 화면을 JPG로 저장합니다.
  await page.screenshot({ path: `public/og/swords/${slug}.jpg`, type: 'jpeg', quality: 72 });
}
await browser.close();
console.log(`${unique.length}개 이미지를 만들었습니다.`);
