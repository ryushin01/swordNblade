// 쇼핑몰의 핵심 흐름을 실제 브라우저로 확인하는 E2E 테스트 모음입니다. 테스트 이름이 곧 "사용자에게 약속한 동작"입니다.
import { expect, type Page, test } from '@playwright/test';

// 공통 도우미입니다.
import {
  expectNoA11yViolations,
  expectNoHorizontalOverflow,
  resetStorageEachTest,
  updateSwordAsAdmin,
  waitForHydration,
  waitForPageTransition,
} from './support';

// 진열대 칸(도검 링크)들을 찾는 로케이터입니다.
const tiles = (page: Page) =>
  page.getByRole('list', { name: /검의 회랑|신화·전설|전설 금속|동양 도검|서양 도검/ }).getByRole('link');

// 테스트마다 저장소를 비우고 시작합니다.
resetStorageEachTest();

// 목록의 기본 동작: 쪽당 개수와 분류 거르기입니다.
test('검의 회랑: 한 쪽에 24점씩 보이고 분류로 거를 수 있다', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: '검의 회랑' })).toBeVisible();
  await expect(tiles(page)).toHaveCount(24);
  await expect(page.getByRole('status').filter({ hasText: '374점 가운데 1–24번째' })).toBeVisible();

  const categories = page.getByRole('navigation', { name: '도검 분류' });
  await expect(categories.getByRole('link')).toHaveCount(9);
  await categories.getByRole('link', { name: '신화·전설' }).click();
  await expect(page).toHaveURL(/category=legend/);
  await expect(page.getByRole('heading', { level: 1, name: '신화·전설' })).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: '114점 가운데 1–24번째' })).toBeVisible();
  await expect(categories.getByRole('link', { name: '신화·전설' })).toHaveAttribute('aria-current', 'page');

  await expectNoA11yViolations(page);
  await expectNoHorizontalOverflow(page);
});

// 분류별 특징(창작·팬 재현·전설 금속)이 목록과 상세에 올바르게 표시되는지 봅니다.
test('판타지 창작: 창작 도검을 따로 거르고, 상세에 창작품이라고 알린다', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('navigation', { name: '도검 분류' }).getByRole('link', { name: '판타지 창작' }).click();
  await expect(page).toHaveURL(/category=fantasy/);
  await expect(page.getByRole('heading', { level: 1, name: '판타지 창작' })).toBeVisible();
  // 한 쪽에 다 들어가면 결과 수만 알립니다.
  await expect(page.getByRole('status').filter({ hasText: /^12점$/ })).toBeVisible();

  await page.goto('/swords/steamwork-greatsword');
  await expect(page.getByRole('heading', { level: 1, name: '증기 기관 대검' })).toBeVisible();
  await expect(page.getByText('장식용 창작품', { exact: true })).toBeVisible();
  await expect(page.getByText('특정 작품의 검을 옮기지 않고', { exact: false })).toBeVisible();
  // 원어 이름이 영어 이름과 같으면 한 번만 보여 줍니다.
  await expect(page.getByText('Steamwork Greatsword', { exact: true })).toHaveCount(1);
  await expectNoA11yViolations(page);
  await expectNoHorizontalOverflow(page);
});

test('게임·작품 속 검: 원작 이름과 출전을 보여 주고, 비공식 팬 재현품이라고 알린다', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('navigation', { name: '도검 분류' }).getByRole('link', { name: '게임·작품 속 검' }).click();
  await expect(page).toHaveURL(/category=fiction/);
  await expect(page.getByRole('heading', { level: 1, name: '게임·작품 속 검' })).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: '88점 가운데 1–24번째' })).toBeVisible();

  await page.goto('/swords/buster-sword');
  await expect(page.getByRole('heading', { level: 1, name: '버스터 소드' })).toBeVisible();
  await expect(page.getByText('バスターソード', { exact: false })).toBeVisible();
  await expect(page.getByText(/파이널 판타지 VII · 1997/)).toBeVisible();
  await expect(page.getByText('비공식 팬 재현품', { exact: true })).toBeVisible();
  await expect(page.getByText('이 쇼핑몰은 권리자와 관계가 없습니다', { exact: false })).toBeVisible();
  await expectNoA11yViolations(page);
  await expectNoHorizontalOverflow(page);
});

test('전설 금속: 분류로 거르고, 금속 이름으로 찾고, 상세에 전승 유래와 장식품 안내를 보여 준다', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('navigation', { name: '도검 분류' }).getByRole('link', { name: '전설 금속' }).click();
  await expect(page).toHaveURL(/category=metal/);
  await expect(page.getByRole('heading', { level: 1, name: '전설 금속' })).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: '35점 가운데 1–24번째' })).toBeVisible();
  await expect(page.getByRole('link', { name: /미스릴 장검/ })).toBeVisible();

  const search = page.getByRole('search', { name: '도검 찾기' });
  await search.getByRole('searchbox').fill('오리하르콘');
  await search.getByRole('button', { name: '찾기' }).click();
  await expect(page.getByRole('status').filter({ hasText: '‘오리하르콘’ 검색 결과 5점' })).toBeVisible();
  await search.getByLabel('형태').selectOption('dagger');
  await search.getByRole('button', { name: '찾기' }).click();
  await expect(page.getByRole('status').filter({ hasText: '‘오리하르콘’ 검색 결과 1점' })).toBeVisible();
  await page.getByRole('link', { name: /오리하르콘 단검/ }).click();

  await expect(page.getByRole('heading', { level: 1, name: '오리하르콘 단검' })).toBeVisible();
  await expect(page.getByText('전설 금속 장식품', { exact: true })).toBeVisible();
  await expect(page.getByText(/크리티아스/).first()).toBeVisible();
  await expectNoA11yViolations(page);
  await expectNoHorizontalOverflow(page);
});

// 특정 도검(칠지도)을 찾기와 연표 두 길로 만날 수 있는지 봅니다.
test('칠지도: 동양 도검으로 찾을 수 있고, 연표 4세기 칸에서 상세로 이어진다', async ({ page }) => {
  await page.goto('/?q=칠지도');
  await expect(page.getByRole('status').filter({ hasText: '‘칠지도’ 검색 결과 1점' })).toBeVisible();
  await page.goto('/timeline');
  await page.getByRole('link', { name: '칠지도' }).click();
  await expect(page).toHaveURL(/\/swords\/chiljido$/);
  await expect(page.getByRole('heading', { level: 1, name: '칠지도' })).toBeVisible();
  await expect(page.getByText('七支刀', { exact: false })).toBeVisible();
  await expect(page.getByText(/이소노카미 신궁/).first()).toBeVisible();
  await expectNoA11yViolations(page);
});

// 소지·구매 안내 문구가 도검 성격에 맞게 나오는지 봅니다.
test('상세: 날이 선 15cm 미만 칼(장도)은 장식용이 아니라 15cm 미만 진검이라고 알린다', async ({ page }) => {
  await page.goto('/swords/jangdo');
  await expect(page.getByText('15cm 미만 진검', { exact: true })).toBeVisible();
  await expect(page.getByText('장식용 재현품', { exact: true })).toHaveCount(0);
  await expect(page.getByText('소지허가 대상', { exact: true })).toHaveCount(0);
});

// 쪽 이동과 거르기 조건이 주소에 남아 공유·새로고침에도 유지되는지 봅니다.
test('쪽 이동과 형태 거르기: 조건이 주소에 남는다', async ({ page }) => {
  await page.goto('/?category=legend');
  const pages = page.getByRole('navigation', { name: '목록 쪽 이동' });
  await expect(pages.getByRole('link', { name: /^1 ?쪽$/ })).toHaveAttribute('aria-current', 'page');
  await pages.getByRole('link', { name: '다음 쪽' }).click();
  await expect(page).toHaveURL(/category=legend.*page=2|page=2.*category=legend/);
  await expect(page.getByRole('status').filter({ hasText: '114점 가운데 25–48번째' })).toBeVisible();
  await expect(pages.getByRole('link', { name: /^2 ?쪽$/ })).toHaveAttribute('aria-current', 'page');
  await pages.getByRole('link', { name: /^5 ?쪽$/ }).click();
  await expect(tiles(page)).toHaveCount(18);
  await expect(pages.getByRole('link', { name: '다음 쪽' })).toHaveCount(0);
  await expectNoA11yViolations(page);
  await expectNoHorizontalOverflow(page);

  await page.goto('/');
  const search = page.getByRole('search', { name: '도검 찾기' });
  await search.getByLabel('형태').selectOption('training');
  await search.getByRole('button', { name: '찾기' }).click();
  await expect(page).toHaveURL(/kind=training/);
  await expect(page.getByRole('status').filter({ hasText: '7점' })).toBeVisible();
  await expect(page.getByRole('link', { name: /죽도/ })).toBeVisible();
  await expect(page.getByRole('navigation', { name: '목록 쪽 이동' })).toHaveCount(0);
});

// 접근성: 키보드의 첫 Tab이 '본문 바로가기' 링크로 가는지 봅니다.
test('본문 바로가기 링크가 첫 초점을 받는다', async ({ page, isMobile }) => {
  // 모바일 프로젝트(Pixel 7)는 터치 기기라 실제 키보드가 없고 Tab 초점 이동이 데스크톱과 달라 이 검사를 건너뜁니다. 데스크톱 프로젝트에서는 늘 돕니다.
  test.skip(isMobile, '키보드 검사는 데스크톱에서만');
  await page.goto('/');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: '본문 바로가기' });
  await expect(skip).toBeFocused();
  await expect(skip).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.locator('main#main')).toBeFocused();
});

// 상세 화면의 주요 정보입니다.
test('상세: 쌍수도의 제원, 허가 안내, 관세 예상을 보여 준다', async ({ page }) => {
  await page.goto('/swords/ssangsudo');
  await expect(page.getByRole('heading', { level: 1, name: '쌍수도' })).toBeVisible();
  await expect(page.getByRole('img', { name: /쌍수도 상품 사진/ })).toBeVisible();
  await expect(page.getByText('소지허가 대상')).toBeVisible();

  await page.getByLabel('배송 국가').selectOption('US');
  await expect(page.getByText('대한민국 → 미국')).toBeVisible();

  await expectNoA11yViolations(page);
  await expectNoHorizontalOverflow(page);
});

// 가장 중요한 흐름: 담기부터 결제 완료까지입니다.
test('구매 흐름: 담기 → 장바구니 관세 계산 → 주문서 오류 안내 → 결제 완료', async ({ page }) => {
  await page.goto('/swords/uchigatana');
  await page.getByRole('button', { name: '장바구니에 담기' }).click();
  await expect(page.getByText('우치가타나 1점을 장바구니에 담았습니다.')).toBeVisible();
  await expect(page.getByRole('link', { name: /장바구니\s*1점/ })).toBeVisible();

  await page.goto('/cart');
  await expect(page.getByRole('table', { name: /장바구니에 담은 도검/ })).toBeVisible();
  await page.getByLabel('배송 국가').selectOption('KR');
  // 일본 출고 4,500,000원 → 한국: 관세 366,800원, 부가세 495,180원
  await expect(page.getByText('일본 → 대한민국')).toBeVisible();
  await expect(page.getByText('5,446,980원').first()).toBeVisible();
  await expectNoA11yViolations(page);
  await expectNoHorizontalOverflow(page);

  await page.getByRole('link', { name: '주문서 작성하기' }).click();
  await expect(page.getByRole('heading', { level: 1, name: '주문서' })).toBeVisible();

  await page.getByRole('button', { name: '결제하기' }).click();
  const alert = page.getByRole('alert').filter({ hasText: '입력 내용을 확인해 주세요.' });
  await expect(alert).toBeFocused();
  await expectNoA11yViolations(page);

  await page.getByLabel(/^받는 분/).fill('김가상');
  await page.getByLabel(/^이메일/).fill('buyer@example.com');
  await page.getByLabel(/^연락처/).fill('010-0000-0000');
  await page.getByLabel(/^우편번호/).fill('03000');
  await page.getByLabel(/^주소/).fill('서울특별시 종로구 가상로 1');
  await page.getByRole('radio', { name: /신용카드/ }).check();
  await page.getByRole('checkbox', { name: /허가를 받았거나/ }).check();
  await page.getByRole('button', { name: '결제하기' }).click();

  await expect(page).toHaveURL(/\/orders\/SNB-\d{8}-\d{4}$/);
  await expect(page.getByRole('heading', { level: 1, name: '주문이 벽에 새겨졌습니다' })).toBeVisible();
  await expect(page.getByText('허가 확인 중')).toBeVisible();
  await expect(page.getByRole('link', { name: /장바구니\s*0점/ })).toBeVisible();
  await expectNoA11yViolations(page);
});

// 주문 금액 보호: 화면에 보인 금액과 서버가 계산한 금액이 다르면 주문하지 않습니다.
test('주문하는 사이 가격이 바뀌면 바뀐 금액을 알리고, 확인한 뒤 다시 결제하면 그 금액으로 주문한다', async ({
  page,
}) => {
  await page.goto('/swords/uchigatana');
  await page.getByRole('button', { name: '장바구니에 담기' }).click();
  await expect(page.getByText('우치가타나 1점을 장바구니에 담았습니다.')).toBeVisible();
  await page.goto('/checkout');
  await expect(page.getByRole('heading', { level: 1, name: '주문서' })).toBeVisible();
  const summary = page.getByRole('complementary', { name: '주문 요약' });
  await expect(summary).toContainText('4,500,000원');

  // 주문서를 보는 사이 어드민이 가격을 바꿉니다(이 화면은 아직 예전 가격을 보여 줌).
  await updateSwordAsAdmin(page, 'uchigatana', { price: 5_000_000 });

  await page.getByLabel(/^받는 분/).fill('김가상');
  await page.getByLabel(/^이메일/).fill('buyer@example.com');
  await page.getByLabel(/^연락처/).fill('010-0000-0000');
  await page.getByLabel(/^우편번호/).fill('03000');
  await page.getByLabel(/^주소/).fill('서울특별시 종로구 가상로 1');
  await page.getByRole('radio', { name: /신용카드/ }).check();
  await page.getByRole('checkbox', { name: /허가를 받았거나/ }).check();
  await page.getByRole('button', { name: '결제하기' }).click();

  // 주문하지 않고 바뀐 금액을 알리며, 주문 요약도 새 가격으로 바뀝니다.
  await expect(page.getByRole('alert').filter({ hasText: '결제 금액이' })).toBeFocused();
  await expect(summary).toContainText('5,000,000원');
  await expectNoA11yViolations(page);

  await page.getByRole('button', { name: '결제하기' }).click();
  await expect(page).toHaveURL(/\/orders\/SNB-\d{8}-\d{4}$/);
  await expect(page.getByRole('region', { name: '주문 내역' })).toContainText('5,000,000원');
});

// 없는 도검 주소의 안내입니다.
test('없는 도검 주소는 안내를 보여 준다', async ({ page }) => {
  await page.goto('/swords/no-such-sword');
  await expect(page.getByRole('heading', { level: 1, name: '찾는 도검이 벽에 없습니다' })).toBeVisible();
});

// 찾기·정렬 조건이 주소에 남고 결과 수를 알립니다.
test('찾기와 정렬: 주소에 남고 결과 수를 알려 준다', async ({ page }) => {
  await page.goto('/');
  const search = page.getByRole('search', { name: '도검 찾기' });
  await search.getByLabel('이름으로 찾기').fill('LongSword');
  await search.getByRole('button', { name: '찾기' }).click();
  await expect(page).toHaveURL(/q=LongSword/);
  // 영문 이름(Longsword)으로 찾고, 대소문자는 가리지 않습니다. 롱소드와 전설 금속 장검 7점이 나옵니다.
  await expect(page.getByRole('status').filter({ hasText: '검색 결과 8점' })).toBeVisible();
  await expect(page.getByRole('link', { name: /롱소드/ })).toBeVisible();

  await page.goto('/?sort=price-desc');
  // 이동 중에 글자를 한 번에 읽으면 실패할 수 있어, 다시 시도하는 단언으로 확인합니다.
  await expect(page.locator('ul a[href^="/swords/"]').first()).toContainText('쌍수도');

  await page.goto('/?q=없는이름');
  await expect(page.getByText('‘없는이름’에 맞는 도검이 없습니다.', { exact: false })).toBeVisible();
  await expectNoA11yViolations(page);
});

// 할인 거르기와 가격 표시입니다.
test('할인: 할인 중인 도검만 거르고, 상세에 정가·할인가·할인율을 보여 준다', async ({ page }) => {
  // 시드 할인의 시작일(오오타치 2027-01-01)이 지나도 결과가 같게, 시작 전 시각으로 브라우저 시계를 고정합니다.
  await page.clock.setFixedTime(new Date('2026-12-15T12:00:00+09:00'));
  await page.goto('/');
  const search = page.getByRole('search', { name: '도검 찾기' });
  await search.getByLabel('할인 중인 도검만').check();
  await search.getByRole('button', { name: '찾기' }).click();
  await expect(page).toHaveURL(/sale=1/);
  // 기한 없는 시드 할인(바이킹 소드 15%)으로 확인합니다. 줄 그은 정가는 화면 낭독기에 '정가'로 읽힙니다.
  const viking = page.getByRole('link', { name: /바이킹 소드.*정가 3,100,000원 할인가 2,635,000원 15% 할인/ });
  await expect(viking).toBeVisible();
  // 시작 전인 할인(오오타치)은 빠지고, 보이는 칸은 모두 할인 중입니다.
  await expect(tiles(page).filter({ hasText: '오오타치' })).toHaveCount(0);
  for (const text of await tiles(page).allTextContents()) expect(text).toMatch(/\d+% 할인/);
  await expectNoA11yViolations(page);

  await viking.click();
  const buy = page.getByRole('region', { name: '구매', exact: true });
  await expect(buy.locator('del')).toContainText('3,100,000원');
  await expect(buy).toContainText('2,635,000원');
  await expect(buy).toContainText('15% 할인');
  await expectNoA11yViolations(page);
});

// 서버 렌더링: 자바스크립트를 끈 브라우저에서도 목록이 보여야 합니다(검색 엔진·느린 기기).
test('서버가 상품 목록을 HTML로 먼저 그린다(자바스크립트 없이도 보임)', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/swords/ssangsudo');
  await expect(page.getByRole('heading', { level: 1, name: '쌍수도' })).toBeVisible();
  // 언어 전환도 서버 HTML에 있어야 hydrate 뒤에 머리글이 넓어지며 본문을 밀지 않습니다.
  await expect(
    page.getByRole('navigation', { name: '언어' }).last().getByRole('link', { name: 'English' }),
  ).toHaveAttribute('href', '/en/swords/ssangsudo');
  await page.goto('/?q=쌍수');
  await expect(page.getByRole('link', { name: /쌍수도/ })).toBeVisible();
  await context.close();
});

// 성능: 화면이 뜨는 동안 내용이 밀리는 정도(CLS)가 기준 안인지 잽니다.
test('상세 화면을 열 때 머리글이나 본문이 밀리지 않는다(CLS 0.1 미만)', async ({ page }) => {
  await page.addInitScript(() => {
    const store = window as unknown as { __cls: number };
    store.__cls = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as unknown as Array<{ value: number }>) store.__cls += entry.value;
    }).observe({ type: 'layout-shift', buffered: true });
  });
  await page.goto('/swords/ssangsudo');
  await expect(page.getByRole('heading', { level: 1, name: '쌍수도' })).toBeVisible();
  // hydrate와 Mock API 응답까지 끝난 뒤의 누적 값을 봅니다.
  await page.waitForLoadState('networkidle');
  expect(await page.evaluate(() => (window as unknown as { __cls: number }).__cls)).toBeLessThan(0.1);
});

// 글꼴: 저장소 안의 글꼴 파일만 받는지 봅니다(바깥 CDN 요청 없음).
test('글꼴: 영문·숫자는 저장소의 Spectral SC만 받고, 한글용 웹 글꼴 파일은 받지 않는다', async ({ page }) => {
  const fonts: string[] = [];
  page.on('request', (request) => {
    if (request.resourceType() === 'font') fonts.push(new URL(request.url()).pathname);
  });

  await page.goto('/');
  await expect(tiles(page).first()).toBeVisible();
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => document.fonts.ready);
  await page.goto('/swords/ssangsudo');
  await expect(page.getByRole('heading', { level: 1, name: '쌍수도' })).toBeVisible();
  await page.waitForLoadState('networkidle');
  // 한글은 운영체제 산세리프라, 받는 글꼴은 영문·숫자용 Spectral SC(next/font/local이 /_next/static/media에 내보냄)뿐이고 많아야 세 굵기다.
  expect(fonts.filter((path) => !path.startsWith('/_next/static/media/'))).toEqual([]);
  expect(new Set(fonts).size).toBeLessThanOrEqual(3);
});

// 아주 긴 이름에도 화면이 가로로 넘치지 않는지 봅니다.
test('어드민에서 아주 긴 이름을 붙여도 상세 화면이 가로로 넘치지 않는다', async ({ page }) => {
  await page.goto('/admin/login');
  await page.getByRole('button', { name: '데모 계정으로 로그인' }).click();
  await expect(page.getByRole('heading', { level: 1, name: '대시보드' })).toBeVisible();
  await page.goto('/admin/products/sw-005');
  await page.getByLabel('이름', { exact: true }).fill('아주아주긴이름의와키자시짧은칼특별한정판재현품');
  await page.getByRole('button', { name: '변경 저장' }).click();
  await expect(page.getByText('상품을 저장했습니다.')).toBeVisible();
  await page.goto('/swords/wakizashi');
  await expect(page.getByRole('heading', { level: 1, name: /아주아주긴이름/ })).toBeVisible();
  await expectNoHorizontalOverflow(page);
});

// 갤러리 조작과 위치 알림입니다. 부조 다섯 시점을 보는 도검(와키자시)으로 확인합니다.
test('상세 갤러리: 이전·다음 버튼과 썸네일로 넘기고 위치를 알린다', async ({ page }) => {
  await page.goto('/swords/wakizashi');
  const gallery = page.getByRole('region', { name: '이미지' });
  await expect(gallery.getByText('1 / 5: 전체 모습')).toBeVisible();
  await gallery.getByRole('button', { name: '다음 이미지' }).click();
  await expect(gallery.getByText('2 / 5: 손잡이 확대')).toBeVisible();
  await expect(gallery.getByRole('button', { name: '이미지 2: 손잡이 확대' })).toHaveAttribute('aria-current', 'true');
  await gallery.getByRole('button', { name: '이미지 3: 칼끝 확대' }).click();
  await expect(gallery.getByRole('img', { name: /칼끝 확대/ })).toBeVisible();
  await expect(gallery.getByRole('button', { name: /^이미지 \d/ })).toHaveCount(5);
  await gallery.getByRole('button', { name: '다음 이미지' }).click();
  await expect(gallery.getByText('4 / 5: 코등이 확대')).toBeVisible();
  await gallery.getByRole('button', { name: '다음 이미지' }).click();
  await expect(gallery.getByText('5 / 5: 칼날 중간 확대')).toBeVisible();
  await gallery.getByRole('button', { name: '다음 이미지' }).click();
  await expect(gallery.getByText('1 / 5: 전체 모습')).toBeVisible();
  await expectNoA11yViolations(page);
  await expectNoHorizontalOverflow(page);
});

// 찜하기 흐름입니다.
test('찜하기: 상세에서 찜하고 찜 목록에서 보고 뺀다', async ({ page }) => {
  await page.goto('/swords/ssangsudo');
  const button = page.getByRole('button', { name: '찜하기' });
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');

  await page
    .getByRole('banner')
    .getByRole('link', { name: /찜 목록/ })
    .click();
  await expect(page.getByRole('heading', { level: 1, name: '찜 목록' })).toBeVisible();
  await expect(page.getByRole('link', { name: /쌍수도/ })).toBeVisible();
  await expect(page).toHaveTitle(/찜 목록/);
  await expectNoA11yViolations(page);
  await expectNoHorizontalOverflow(page);

  await page.getByRole('button', { name: '쌍수도 찜 해제' }).click();
  await expect(page.getByText('아직 찜한 도검이 없습니다.')).toBeVisible();
});

// 함께 볼 도검입니다.
test('함께 볼 도검: 상세 아래에 같은 지역의 도검을 보여 준다', async ({ page }) => {
  await page.goto('/swords/ssangsudo');
  const related = page.getByRole('list', { name: '함께 볼 도검' });
  await expect(related.getByRole('link')).toHaveCount(4);
  await expect(related.getByRole('link', { name: /쌍수도/ })).toHaveCount(0);
});

// 도검 비교: 고른 도검이 주소에 남습니다.
test('도검 비교: 상세에서 넘어와 도검을 더 고르면 주소에 남고 제원 표로 본다', async ({ page }) => {
  await page.goto('/swords/ssangsudo');
  await page.getByRole('link', { name: '다른 도검과 비교' }).click();
  await expect(page).toHaveURL(/\/compare\?a=ssangsudo/);
  await expect(page.getByLabel('1번째 도검')).toHaveValue('ssangsudo');

  await page.getByLabel('2번째 도검').selectOption('wakizashi');
  await page.getByRole('button', { name: '비교하기' }).click();
  await expect(page).toHaveURL(/a=ssangsudo.*b=wakizashi/);
  const table = page.getByRole('table', { name: '고른 도검의 제원 비교' });
  await expect(table.getByRole('columnheader', { name: '와키자시' })).toBeVisible();
  await expect(table.getByRole('rowheader', { name: '칼날 길이' })).toBeVisible();
  await expect(page).toHaveTitle(/도검 비교/);
  await expectNoA11yViolations(page);
  await expectNoHorizontalOverflow(page);

  // 공유하기: 고른 조합이 주소 뒤 값에 있으므로 그 값까지 담아 공유합니다. 공유 시트를 가짜로 바꿔 넘어온 값을 확인합니다.
  await page.evaluate(() => {
    const w = window as unknown as { __shared?: { title?: string; text?: string; url?: string } };
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: (data: { title?: string; text?: string; url?: string }) => {
        w.__shared = data;
        return Promise.resolve();
      },
    });
  });
  await page.getByRole('button', { name: '공유하기' }).click();
  const shared = await page.evaluate(
    () => (window as unknown as { __shared?: { title?: string; text?: string; url?: string } }).__shared,
  );
  expect(shared?.title).toBe('도검 비교');
  expect(shared?.text).toBe('쌍수도 · 와키자시');
  expect(shared?.url).toMatch(/\/compare\?a=ssangsudo&b=wakizashi/);
});

// 겹쳐 보기는 두 점 이상일 때만 나오고, 대장간에서 벼린 검은 도검을 바꿔 골라도 남습니다.
test('도검 비교: 윤곽을 겹쳐 보고, 대장간에서 벼린 검을 실제 도검과 견준다', async ({ page }) => {
  await page.goto('/compare?a=ssangsudo');
  await expect(page.getByRole('table', { name: '고른 도검의 제원 비교' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '겹쳐 보기' })).toHaveCount(0);

  await page.goto('/forge?name=새벽&length=900&guard=disc&grip=250');
  await page.getByRole('link', { name: '이 도검과 견주기' }).click();
  await expect(page).toHaveURL(/\/compare\?mine=/);
  const overlay = page.getByRole('region', { name: '겹쳐 보기' });
  await expect(overlay.getByRole('img', { name: /코등이에 맞춰 겹친 윤곽: .+, 새벽/ })).toBeVisible();
  await expect(overlay.getByRole('listitem').filter({ hasText: '새벽' })).toContainText('칼날 90 cm');

  await page.getByLabel('2번째 도검').selectOption('claymore');
  await page.getByRole('button', { name: '비교하기' }).click();
  await expect(page).toHaveURL(/mine=.*b=claymore/);
  const table = page.getByRole('table', { name: '고른 도검의 제원 비교' });
  await expect(table.getByRole('columnheader')).toHaveCount(4);
  await expect(table.getByRole('cell', { name: '팔지 않음' })).toBeVisible();
  await expectNoA11yViolations(page);
  await page.setViewportSize({ width: 375, height: 812 });
  await expectNoHorizontalOverflow(page);

  await page.getByRole('link', { name: '벼린 검 빼기' }).click();
  await expect(page).not.toHaveURL(/mine=/);
  await expect(table.getByRole('columnheader')).toHaveCount(3);
});

test('전설 금속과 칠지도: 찜하고 비교할 수 있다', async ({ page }) => {
  await page.goto('/swords/mithril-rapier');
  await page.getByRole('button', { name: '찜하기' }).click();
  await page
    .getByRole('banner')
    .getByRole('link', { name: /찜 목록/ })
    .click();
  await expect(page.getByRole('link', { name: /미스릴 레이피어/ })).toBeVisible();

  await page.goto('/compare?a=mithril-rapier');
  await expect(page.getByLabel('1번째 도검')).toHaveValue('mithril-rapier');
  await page.getByLabel('2번째 도검').selectOption('chiljido');
  await page.getByRole('button', { name: '비교하기' }).click();
  const table = page.getByRole('table', { name: '고른 도검의 제원 비교' });
  await expect(table.getByRole('columnheader', { name: '미스릴 레이피어' })).toBeVisible();
  await expect(table.getByRole('columnheader', { name: '칠지도' })).toBeVisible();
  await expect(table.getByRole('cell', { name: '전설 금속' })).toBeVisible();
  await expectNoA11yViolations(page);
});

// 검색 엔진용 정보(sitemap·robots·공유 정보·구조화 데이터)입니다.
test('검색 엔진: sitemap, robots, 공유 정보, 상품 구조화 데이터', async ({ page, request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(sitemap).toContain('/en/swords/ssangsudo');
  expect(sitemap).toContain('/swords/bongukgeom');
  expect(await (await request.get('/robots.txt')).text()).toContain('sitemap.xml');
  expect((await request.get('/og.jpg')).status()).toBe(200);
  expect((await request.get('/og/swords/ssangsudo.jpg')).status()).toBe(200);

  await page.goto('/swords/ssangsudo');
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', '쌍수도');
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /\/og\/swords\/ssangsudo\.jpg/);
  const product = JSON.parse(
    (await page.locator('script[type="application/ld+json"]').textContent()) ?? '{}',
  ) as Record<string, unknown>;
  expect(product['@type']).toBe('Product');
  expect(product).not.toHaveProperty('offers');
});

// 도검 연표입니다.
test('도검 연표: 시대와 지역 표로 역사 도검을 본다', async ({ page }) => {
  await page.goto('/timeline');
  await expect(page.getByRole('heading', { level: 1, name: '도검 연표' })).toBeVisible();
  const table = page.getByRole('table', { name: '시대와 지역별 역사 도검' });
  await expect(table.getByRole('rowheader', { name: '18~19세기' })).toBeVisible();
  await expect(table.getByRole('columnheader', { name: '동양 도검' })).toBeVisible();
  // 연대가 없는 신화·전설, 판타지 창작, 게임·작품 속 검은 연표에 넣지 않습니다.
  await expect(table.getByRole('columnheader', { name: '신화·전설' })).toHaveCount(0);
  await expect(table.getByRole('columnheader', { name: '판타지 창작' })).toHaveCount(0);
  await expect(table.getByRole('columnheader', { name: '게임·작품 속 검' })).toHaveCount(0);
  await table.getByRole('link', { name: '쌍수도' }).click();
  await expect(page).toHaveURL(/\/swords\/ssangsudo$/);
  await page.goto('/timeline');
  await expect(page).toHaveTitle(/도검 연표/);
  await expectNoA11yViolations(page);
  await expectNoHorizontalOverflow(page);
});

// 검 이야기입니다.
test('검 이야기: 목록에서 한 편을 읽고, 도검과 서로 오간다', async ({ page }) => {
  await page.goto('/tales');
  await expect(page.getByRole('heading', { level: 1, name: '검 이야기' })).toBeVisible();
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(13);
  await expectNoA11yViolations(page);
  await expectNoHorizontalOverflow(page);
  await page.getByRole('link', { name: /로마가 칼을 바꾸게 한 적/ }).click();
  await expect(page).toHaveURL(/\/tales\/cannae$/);
  await expect(page.getByRole('heading', { level: 1, name: '로마가 칼을 바꾸게 한 적' })).toBeVisible();
  await expect(page.getByRole('region', { name: '전하는 글' })).toContainText('폴리비오스');
  await expectNoA11yViolations(page);
  await expectNoHorizontalOverflow(page);
  await page.getByRole('link', { name: '팔카타' }).click();
  await expect(page.getByRole('heading', { level: 1, name: '팔카타' })).toBeVisible();
  await page.getByRole('link', { name: '이 검의 이야기: 로마가 칼을 바꾸게 한 적' }).click();
  await expect(page).toHaveURL(/\/tales\/cannae$/);
  // 시대순으로 앞뒤 이야기를 잇습니다.
  await page
    .getByRole('navigation', { name: '다른 이야기' })
    .getByRole('link', { name: /다음 이야기/ })
    .click();
  await expect(page.getByRole('heading', { level: 1, name: '투구를 고치게 한 낫칼' })).toBeVisible();
});

// 대장간입니다.
test('대장간: 부품을 고르면 제원이 바뀌고, 주소를 다시 열면 같은 검이 나온다', async ({ page }) => {
  await page.goto('/timeline');
  await page.getByRole('button', { name: '메뉴 열기' }).click();
  await page.getByRole('link', { name: '대장간' }).click();
  await expect(page.getByRole('heading', { level: 1, name: '대장간' })).toBeVisible();
  const result = page.getByRole('region', { name: '벼린 검' });
  await expect(result.getByText('한 손에 쥐는 검', { exact: false })).toBeVisible();
  // 양날 칼에는 휘어짐이 없습니다.
  await expect(page.getByRole('slider', { name: '휘어짐' })).toHaveCount(0);

  await page.getByRole('button', { name: '휜 도' }).click();
  await expect(page.getByRole('slider', { name: '휘어짐' })).toHaveValue('20');
  await expect(result.getByText('두 손에 쥐는 검', { exact: false })).toBeVisible();
  await expect(result.getByRole('link', { name: '우치가타나' })).toBeVisible();

  // 라디오와 막대는 키보드로도 고릅니다.
  const colors = page.getByRole('group', { name: '손잡이·보석 색' });
  await colors.getByRole('radio', { name: '남색' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(colors.getByRole('radio', { name: '녹색' })).toBeChecked();
  await page.getByRole('slider', { name: '칼날 길이' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('slider', { name: '칼날 길이' })).toHaveValue('720');
  await page.getByRole('textbox', { name: '검 이름' }).fill('달 그림자');
  await expect(page.getByRole('img', { name: /^달 그림자: 휜 외날 칼날 72 cm의 부조/ })).toBeVisible();
  await expectNoA11yViolations(page);
  await expectNoHorizontalOverflow(page);

  await expect(page).toHaveURL(/name=/);
  await page.reload();
  await expect(page.getByRole('img', { name: /^달 그림자/ })).toBeVisible();
  await expect(colors.getByRole('radio', { name: '녹색' })).toBeChecked();
});

// 최근 본 도검입니다.
test('최근 본 도검: 앞서 본 도검을 상세 아래에 보여 준다', async ({ page }) => {
  await page.goto('/swords/hwando');
  await expect(page.getByRole('heading', { name: '최근 본 도검' })).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1, name: '환도' })).toBeVisible();
  // 제목은 서버 HTML이라 hydrate 전에도 보이므로, 본 기록이 저장된 뒤에 다음 도검으로 갑니다.
  await page.waitForFunction(() => localStorage.getItem('snb-recent-v1')?.includes('sw-002') ?? false);
  await page.goto('/swords/ssangsudo');
  const recent = page.getByRole('list', { name: '최근 본 도검' });
  await expect(recent.getByRole('link', { name: /환도/ })).toBeVisible();
  await expect(recent.getByRole('link', { name: /쌍수도/ })).toHaveCount(0);
});

// 화면 전환(React ViewTransition) 관련 테스트입니다. 부조가 이어지는 전환, 동작 줄이기, 404, 스크롤 위치 복원 등을 확인합니다.
test.describe('화면 전환', () => {
  /**
   * 그려진 프레임마다 화면 전환(View Transitions)의 애니메이션이 돌고 있는지 기록합니다.
   * 전환의 사진들은 ::view-transition-… 가상 요소에서 움직이므로, 그 가상 요소의 이름을 모으고 움직인 프레임 수를 셉니다.
   * 앱 안 이동은 문서를 새로 받지 않아 이 기록이 이동 뒤에도 남습니다.
   */
  async function trackTransition(page: Page) {
    await page.evaluate(() => {
      const w = window as unknown as { __vtFrames: number; __vtPseudo: string[] };
      w.__vtFrames = 0;
      w.__vtPseudo = [];
      const tick = () => {
        const pseudo = document
          .getAnimations()
          .map((a) => (a.effect instanceof KeyframeEffect ? (a.effect.pseudoElement ?? '') : ''))
          .filter((name) => name.startsWith('::view-transition'));
        if (pseudo.length > 0) w.__vtFrames += 1;
        for (const name of pseudo) if (!w.__vtPseudo.includes(name)) w.__vtPseudo.push(name);
        requestAnimationFrame(tick);
      };
      tick();
    });
  }
  const transitionFrames = (page: Page) =>
    page.evaluate(() => (window as unknown as { __vtFrames: number }).__vtFrames);
  const transitionPseudo = (page: Page) =>
    page.evaluate(() => (window as unknown as { __vtPseudo: string[] }).__vtPseudo);

  /**
   * 화면이 열린 뒤 몇 프레임 기다립니다. 사람이 스크롤하듯, 화면이 자리를 잡은 뒤에 움직입니다.
   */
  const waitForFrames = (page: Page, frames = 15) =>
    page.evaluate(
      (count) =>
        new Promise<void>((resolve) => {
          let left = count;
          const tick = () => (--left <= 0 ? resolve() : requestAnimationFrame(tick));
          requestAnimationFrame(tick);
        }),
      frames,
    );
  const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY));

  /**
   * 스크롤 위치가 30프레임 동안 그대로일 때까지 기다린 뒤 그 위치를 돌려줍니다. 모바일에서는 수화 뒤 머리글의 언어 링크가
   * 생기며 높이가 바뀌어, 브라우저가 보던 내용을 지키려고 스크롤을 48px 더 내립니다(scroll anchoring).
   */
  const settledScrollY = async (page: Page) => {
    await page.waitForFunction(
      () =>
        new Promise<boolean>((resolve) => {
          const start = window.scrollY;
          let frames = 0;
          const check = () => {
            if (window.scrollY !== start) return resolve(false);
            if (++frames >= 30) return resolve(true);
            requestAnimationFrame(check);
          };
          requestAnimationFrame(check);
        }),
      undefined,
      { polling: 100 },
    );
    return scrollY(page);
  };
  const distanceFrom = (page: Page, position: number) => async () => Math.abs((await scrollY(page)) - position);

  /** 검의 회랑의 첫 카드를 눌러 상세로 갑니다. 그 도검의 주소(slug)를 돌려줍니다. */
  async function openFirstSword(page: Page) {
    await page.goto('/');
    await waitForHydration(page);
    const card = page.locator('main a[href*="/swords/"]').first();
    await expect(card).toBeVisible();
    const slug = (await card.getAttribute('href'))?.split('/').pop() ?? '';
    await trackTransition(page);
    await card.click();
    await expect(page).toHaveURL(new RegExp(`/swords/${slug}$`));
    // 상세의 큰 그림입니다(부조면 SVG, 상품 사진이면 <img>).
    await expect(page.locator('main .relief-stage :is(svg[role="img"], img)').first()).toBeVisible();
    await waitForPageTransition(page);
    return slug;
  }

  test('도검 카드를 누르면 카드의 부조가 상세의 부조로 이어지며 화면이 바뀌고, 끝나면 화면이 하나만 남는다', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const slug = await openFirstSword(page);
    // 전환이 여러 프레임에 걸쳐 움직였습니다.
    expect(await transitionFrames(page)).toBeGreaterThan(5);
    // 카드와 상세의 부조가 같은 이름(sword-<slug>)으로 짝지어 움직였습니다.
    expect((await transitionPseudo(page)).some((name) => name.includes(`sword-${slug}`))).toBe(true);
    await expect(page.locator('[data-route]')).toHaveCount(1);
    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
    await waitForPageTransition(page);
  });

  test('동작 줄이기를 켜면 움직이지 않고 바로 바뀐다(전환은 몇 프레임 안)', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openFirstSword(page);
    // CSS가 전환의 애니메이션을 끄므로(globals.css), 준비와 정리에 드는 몇 프레임 말고는 움직임이 없습니다.
    expect(await transitionFrames(page)).toBeLessThanOrEqual(4);
  });

  test('언어를 바꾸면 문서를 새로 받아 화면이 하나만 남는다', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/');
    await page.getByRole('navigation', { name: '언어' }).last().getByRole('link', { name: 'English' }).click();
    await expect(page).toHaveURL(/\/en$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('[data-route]')).toHaveCount(1);
  });

  test('없는 주소는 404로 응답한다', async ({ request }) => {
    expect((await request.get('/no/such/page')).status()).toBe(404);
    expect((await request.get('/en/no/such/page')).status()).toBe(404);
  });

  test('앱 안에서 없는 주소로 이동하면 떠난 화면이 남지 않고 404만 보인다', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/');
    await waitForHydration(page);
    await expect(page.getByRole('heading', { level: 1, name: '검의 회랑' })).toBeVisible();
    // 깨진 내부 링크를 누른 것과 같은 클라이언트 이동
    await page.evaluate(() =>
      (window as unknown as { next: { router: { push: (href: string) => void } } }).next.router.push('/no/such/page'),
    );
    await expect(page).toHaveURL(/\/no\/such\/page$/);
    await waitForPageTransition(page);
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    await expect(page.getByRole('heading', { level: 1, name: '검의 회랑' })).toHaveCount(0);
  });

  for (const reducedMotion of ['no-preference', 'reduce'] as const) {
    test(`도검 상세에서 뒤로 가면 벽의 보던 자리로 돌아온다(동작 줄이기: ${reducedMotion})`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion });
      await page.goto('/');
      await waitForHydration(page);
      await waitForFrames(page);
      const card = page.locator('a[href*="/swords/"]').nth(10);
      await card.scrollIntoViewIfNeeded();
      const wallScroll = await settledScrollY(page);
      expect(wallScroll).toBeGreaterThan(0);
      await card.click();
      await expect(page).toHaveURL(/\/swords\//);
      await waitForPageTransition(page);
      await page.goBack();
      await expect(page).toHaveURL(/\/$/);
      await waitForPageTransition(page);
      await expect.poll(distanceFrom(page, wallScroll)).toBeLessThanOrEqual(10);
    });
  }

  // 새로고침하면 브라우저가 보던 위치를 되살립니다. 화면 전환 코드가 그 위치를 지우지 않아야 합니다.
  test('새로고침해도 보던 자리를 지키고, 그 자리에서 상세로 갔다 돌아와도 같은 자리다', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/');
    await waitForHydration(page);
    await waitForFrames(page);
    const card = page.locator('a[href*="/swords/"]').nth(10);
    await card.scrollIntoViewIfNeeded();
    const wallScroll = await settledScrollY(page);
    expect(wallScroll).toBeGreaterThan(0);

    await page.reload();
    await waitForHydration(page);
    // 브라우저가 서버 HTML(머리글이 48px 낮음)에서 위치를 되살린 뒤 머리글이 커지면, 스크롤 고정으로 그만큼 더 내려갈 수 있습니다.
    const reloaded = await settledScrollY(page);
    expect(reloaded).toBeGreaterThan(wallScroll - 10);
    expect(reloaded).toBeLessThan(wallScroll + 60);

    // 새로고침 뒤 스크롤하지 않고 바로 이동해도, 되살린 위치가 기록돼 있어야 합니다.
    await card.click();
    await expect(page).toHaveURL(/\/swords\//);
    await waitForPageTransition(page);
    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
    await waitForPageTransition(page);
    await expect.poll(distanceFrom(page, reloaded)).toBeLessThanOrEqual(10);
  });
});
