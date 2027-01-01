// 오프라인 E2E: 사이트 밖으로 나가는 요청을 모두 끊은 상태에서 모든 화면이 내용과 함께 뜨는지 확인합니다.
// 이 프로젝트의 약속("인터넷이 끊겨도 동작")을 지키는 안전망입니다. 새 화면을 더하면 여기에도 넣습니다.
import { expect, type Page, test } from '@playwright/test';

// 공통 도우미입니다.
import { expectNoA11yViolations, fillCheckout, resetStorageEachTest } from './support';

/*
 * 오프라인 검사: 사이트 밖으로 나가는 요청을 모두 끊은 채 쇼핑몰의 모든 화면과 주요 상태가 내용과 함께 뜨는지,
 * axe(WCAG 2.2 AA)를 통과하는지 봅니다. 어드민(/admin)도 이 주소로 열어 multi-zones 너머까지 확인합니다.
 * 도검 자료는 브라우저 Mock API(MSW)와 시드 JSON, 일러스트는 코드(SVG), 3D 모델과 글꼴은 저장소 파일이라 바깥 요청이 없어야 합니다.
 * 테스트용 빌드에는 .env가 없어 Sentry도 켜지지 않습니다.
 * 운영 주소를 검사할 때(E2E_BASE_URL, live-check.yml)는 그 주소만 열어 두므로, 배포본에서 바깥이 끊겼을 때도 같은 검사가 됩니다.
 */

// 테스트마다 저장소를 비우고 시작합니다.
resetStorageEachTest();

let blocked: string[] = [];

// 테스트마다 사이트 밖 요청을 가로채 끊고, 끊은 주소를 기록합니다.
test.beforeEach(async ({ context, baseURL }) => {
  const allowed = new Set(['localhost', '127.0.0.1', new URL(baseURL ?? 'http://localhost').hostname]);
  blocked = [];
  await context.route(
    (url) => !allowed.has(url.hostname),
    (route) => {
      blocked.push(route.request().url());
      return route.abort('internetdisconnected');
    },
  );
});

// 테스트가 끝나면 바깥으로 나가려던 요청이 0건이었는지 확인합니다.
test.afterEach(() => {
  expect(blocked).toEqual([]);
});

/** 화면을 열고 첫 제목이 보이면 axe까지 돌립니다. */
// 주소를 열고 제목이 보이는지, 접근성 위반이 없는지 한 번에 확인하는 도우미입니다.
async function openAndCheck(page: Page, path: string, heading: string | RegExp) {
  await page.goto(path);
  await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
  await expectNoA11yViolations(page);
}

/** 검의 회랑 목록의 칸(링크) */
// 진열대 칸(도검 링크)들을 찾는 로케이터입니다.
const tiles = (page: Page) =>
  page.getByRole('list', { name: /검의 회랑|전설 금속|The Hall of Blades|Legendary Metals/ }).getByRole('link');

// 첫 화면: 목록, 분류, 쪽 이동, 찾기, 빈 결과까지 오프라인에서 확인합니다.
test('오프라인: 검의 회랑 — 목록·분류(전설 금속)·쪽 이동·찾기·빈 결과', async ({ page }) => {
  await openAndCheck(page, '/', '검의 회랑');
  await expect(page.getByRole('status').filter({ hasText: '374점 가운데 1–24번째' })).toBeVisible();
  await expect(tiles(page)).toHaveCount(24);

  await page.getByRole('navigation', { name: '도검 분류' }).getByRole('link', { name: '전설 금속' }).click();
  await expect(page.getByRole('heading', { level: 1, name: '전설 금속' })).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: '35점 가운데 1–24번째' })).toBeVisible();
  await expect(page.getByRole('link', { name: /미스릴 장검/ })).toBeVisible();
  await expectNoA11yViolations(page);

  await openAndCheck(page, '/?category=metal&page=2', '전설 금속');
  await expect(page.getByRole('status').filter({ hasText: '35점 가운데 25–35번째' })).toBeVisible();
  await expect(tiles(page)).toHaveCount(11);

  await openAndCheck(page, '/?q=오리하르콘', '검의 회랑');
  await expect(page.getByRole('status').filter({ hasText: '‘오리하르콘’ 검색 결과 5점' })).toBeVisible();

  await openAndCheck(page, '/?q=없는도검이름', '검의 회랑');
  await expect(page.getByText('‘없는도검이름’에 맞는 도검이 없습니다. 다른 이름으로 찾아보세요.')).toBeVisible();
});

// 인트로는 입장 쿠키가 없는 상태에서 따로 확인합니다.
test.describe('인트로', () => {
  // 입장 쿠키 없이 처음 온 손님으로 엽니다.
  test.use({ storageState: { cookies: [], origins: [] } });

  // 3D 모델 파일도 저장소 안에 있어 오프라인에서 열려야 합니다.
  test('오프라인: 첫 화면 인트로의 3D 검이 저장소의 모델 파일로 열린다', async ({ page }) => {
    await page.goto('/');
    // 모델(.gltf·.bin·그림)은 public/models의 파일입니다. 바깥이 끊겨도 '불러오는 중'이나 '보여 줄 수 없습니다'에 머물지 않습니다.
    await expect(page.getByRole('button', { name: '확대' })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText('이 브라우저에서는 3D 검을 보여 줄 수 없습니다.')).toHaveCount(0);
    await expectNoA11yViolations(page);
  });
});

// 상세 화면의 모든 구역이 오프라인에서 뜨는지 봅니다.
test('오프라인: 상세 — 부조 갤러리·관세 계산·후기·함께 볼 도검, 전설 금속 상세, 없는 도검', async ({ page }) => {
  await openAndCheck(page, '/swords/ssangsudo', '쌍수도');
  await expect(page.getByRole('img', { name: /쌍수도 상품 사진/ })).toBeVisible();

  const gallery = page.getByRole('region', { name: '이미지' });
  // 쌍수도는 폴더 사진 다섯 장을 보여 줍니다(저장소 파일이라 오프라인에서도 뜸).
  await expect(gallery.getByText('1 / 5: 사진 1')).toBeVisible();
  await gallery.getByRole('button', { name: '다음 이미지' }).click();
  await expect(gallery.getByText('2 / 5: 사진 2')).toBeVisible();
  await gallery.getByRole('button', { name: '이미지 5: 사진 5' }).click();
  const fifth = gallery.getByRole('img', { name: '쌍수도 상품 사진 5' });
  await expect(fifth).toBeVisible();
  await expect.poll(() => fifth.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);

  await page.getByLabel('배송 국가').selectOption('US');
  await expect(page.getByText('대한민국 → 미국')).toBeVisible();
  await expect(page.getByRole('region', { name: /구매 후기/ })).toContainText('구매한 회원만 후기를 쓸 수 있습니다.');
  await expect(page.getByRole('list', { name: '함께 볼 도검' }).getByRole('link')).toHaveCount(4);
  await expectNoA11yViolations(page);

  await openAndCheck(page, '/swords/mithril-longsword', '미스릴 장검');
  await expect(page.getByText('전설 금속 장식품', { exact: true })).toBeVisible();

  // 시드에 없는 주소: 브라우저 Mock API에서 찾아본 뒤 없다고 알립니다.
  await openAndCheck(page, '/swords/no-such-sword', '찾는 도검이 벽에 없습니다');
});

// 비교·연표·대장간·찜 화면입니다.
test('오프라인: 비교·연표·검 이야기·대장간·찜(빈 목록 포함)', async ({ page }) => {
  await openAndCheck(page, '/compare', '도검 비교');
  await expect(page.getByText('비교할 도검을 골라 주세요.')).toBeVisible();

  await openAndCheck(page, '/compare?a=mithril-rapier&b=chiljido', '도검 비교');
  const table = page.getByRole('table', { name: '고른 도검의 제원 비교' });
  await expect(table.getByRole('columnheader', { name: '미스릴 레이피어' })).toBeVisible();
  await expect(table.getByRole('columnheader', { name: '칠지도' })).toBeVisible();

  await openAndCheck(page, '/timeline', '도검 연표');
  await expect(
    page.getByRole('table', { name: '시대와 지역별 역사 도검' }).getByRole('link', { name: '쌍수도' }),
  ).toBeVisible();

  await openAndCheck(page, '/tales', '검 이야기');
  await openAndCheck(page, '/tales/mactan', '얕은 바다에서 멈춘 세계 일주');

  await openAndCheck(page, '/forge?shape=curved&name=Moon', '대장간');
  await expect(page.getByRole('img', { name: /^Moon/ })).toBeVisible();

  await openAndCheck(page, '/wishlist', '찜 목록');
  await expect(page.getByText('아직 찜한 도검이 없습니다.')).toBeVisible();

  await page.goto('/swords/hwando');
  await page.getByRole('button', { name: '찜하기' }).click();
  await expect(page.getByRole('button', { name: '찜하기' })).toHaveAttribute('aria-pressed', 'true');
  await openAndCheck(page, '/wishlist', '찜 목록');
  await expect(page.getByRole('link', { name: /환도/ })).toBeVisible();
});

// 주문 흐름 전체(빈 장바구니부터 결제 완료, 비회원 조회까지)입니다.
test('오프라인: 주문 — 빈 장바구니·관세 계산·주문서 오류·결제 완료·비회원 조회·없는 주문', async ({ page }) => {
  await openAndCheck(page, '/cart', '장바구니');
  await expect(page.getByText('장바구니가 비어 있습니다.')).toBeVisible();
  await openAndCheck(page, '/checkout', '주문서');
  await expect(page.getByText('주문할 도검이 없습니다.')).toBeVisible();

  await page.goto('/swords/uchigatana');
  await page.getByRole('button', { name: '장바구니에 담기' }).click();
  await expect(page.getByText('우치가타나 1점을 장바구니에 담았습니다.')).toBeVisible();

  await openAndCheck(page, '/cart', '장바구니');
  await page.getByLabel('배송 국가').selectOption('KR');
  // 일본 출고 4,500,000원 → 한국: 관세 366,800원, 부가세 495,180원
  await expect(page.getByText('일본 → 대한민국')).toBeVisible();
  await expect(page.getByText('5,446,980원').first()).toBeVisible();

  await page.getByRole('link', { name: '주문서 작성하기' }).click();
  await expect(page.getByRole('heading', { level: 1, name: '주문서' })).toBeVisible();
  await page.getByRole('button', { name: '결제하기' }).click();
  await expect(page.getByRole('alert').filter({ hasText: '입력 내용을 확인해 주세요.' })).toBeFocused();
  await expectNoA11yViolations(page);

  await fillCheckout(page);
  await page.getByRole('button', { name: '결제하기' }).click();
  await expect(page).toHaveURL(/\/orders\/SNB-\d{8}-\d{4}$/);
  await expect(page.getByRole('heading', { level: 1, name: '주문이 벽에 새겨졌습니다' })).toBeVisible();
  await expectNoA11yViolations(page);
  const orderId = new URL(page.url()).pathname.split('/').pop() ?? '';

  await openAndCheck(page, '/orders/lookup', '비회원 주문 조회');
  await page.getByRole('textbox', { name: /^주문번호/ }).fill(orderId);
  await page.getByRole('textbox', { name: /^이메일/ }).fill('buyer@example.com');
  await page.getByRole('button', { name: '주문 찾기' }).click();
  await expect(page).toHaveURL(new RegExp(`/orders/${orderId}$`));
  await expect(page.getByRole('heading', { level: 1, name: '주문이 벽에 새겨졌습니다' })).toBeVisible();

  await openAndCheck(page, '/orders/SNB-20000101-9999', '주문을 찾을 수 없습니다');
});

// 회원 화면: 로그인 전 안내와 로그인 오류입니다.
test('오프라인: 회원 — 로그인 전 내 계정·로그인 오류 안내', async ({ page }) => {
  await openAndCheck(page, '/account', '내 계정');
  await expect(page.getByText('내 계정을 보려면 로그인해 주세요.')).toBeVisible();

  await openAndCheck(page, '/login', '로그인');
  await page.getByRole('main').getByRole('button', { name: '로그인' }).click();
  await expect(page.getByRole('alert').filter({ hasText: '입력 내용을 확인해 주세요.' })).toBeFocused();
  await expectNoA11yViolations(page);
});

// 회원 화면: 가입부터 로그아웃까지입니다.
test('오프라인: 회원 — 회원가입·내 계정·후기 안내·로그아웃', async ({ page }) => {
  await openAndCheck(page, '/signup', '회원가입');
  await page.getByLabel(/^이름/).fill('김가상');
  await page.getByLabel(/^이메일/).fill('offline@example.com');
  await page.getByLabel(/^비밀번호 \(/).fill('sword1234');
  await page.getByLabel(/^비밀번호 확인/).fill('sword1234');
  await page.getByRole('button', { name: '가입하기' }).click();

  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByText('offline@example.com')).toBeVisible();
  await expect(page.getByText('아직 주문이 없습니다.')).toBeVisible();
  await expect(page).toHaveTitle(/내 계정/);
  await expectNoA11yViolations(page);

  await page.goto('/swords/uchigatana');
  await expect(page.getByText('이 도검을 구매하면 후기를 쓸 수 있습니다.')).toBeVisible();

  await page.goto('/account');
  await page.getByRole('button', { name: '로그아웃' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('banner').getByRole('link', { name: '로그인' })).toBeVisible();
});

// 없는 주소의 404 화면입니다.
test('오프라인: 없는 주소(404)는 한국어·영어 안내 화면을 보여 준다', async ({ page }) => {
  await openAndCheck(page, '/no-such-page', '이 자리에는 아무것도 새겨져 있지 않습니다');
  await openAndCheck(page, '/en/no-such-page', 'Nothing is carved in this spot');
});

// 영어 화면들입니다.
test('오프라인: 영어 화면 — 목록·분류·상세·비교·연표', async ({ page }) => {
  await openAndCheck(page, '/en', 'The Hall of Blades');
  await expect(page.getByRole('link', { name: /Excalibur.*₩12,000,000/ })).toBeVisible();
  await openAndCheck(page, '/en?category=metal', 'Legendary Metals');
  await expect(tiles(page)).toHaveCount(24);
  await openAndCheck(page, '/en/swords/uchigatana', 'Uchigatana');
  await expect(page.getByRole('region', { name: 'Images' })).toBeVisible();
  await openAndCheck(page, '/en/compare?a=ssangsudo&b=wakizashi', 'Compare swords');
  await expect(page.getByRole('table', { name: 'Specifications of the chosen swords' })).toBeVisible();
  await openAndCheck(page, '/en/timeline', 'Sword timeline');
});

test('오프라인: 영어 화면 — 장바구니·찜·회원·주문 조회', async ({ page }) => {
  await openAndCheck(page, '/en/cart', 'Cart');
  await expect(page.getByText('Your cart is empty.')).toBeVisible();
  await openAndCheck(page, '/en/wishlist', 'Wishlist');
  await expect(page.getByText('You have not saved any swords yet.')).toBeVisible();
  await openAndCheck(page, '/en/login', 'Log in');
  await openAndCheck(page, '/en/signup', 'Sign up');
  await openAndCheck(page, '/en/account', 'My account');
  await expect(page.getByText('Please log in to see your account.')).toBeVisible();
  await openAndCheck(page, '/en/orders/lookup', 'Find your order');
});

// 어드민도 같은 사이트의 /admin 아래에서 오프라인으로 떠야 합니다.
test('오프라인: 어드민(/admin) 데모 로그인·대시보드·상품·주문이 내용과 함께 뜬다', async ({ page }) => {
  await page.goto('/admin/login');
  await page.getByRole('button', { name: '데모 계정으로 로그인' }).click();
  await expect(page.getByRole('heading', { level: 1, name: '대시보드' })).toBeVisible();
  await expect(page.getByText('374', { exact: true })).toBeVisible();

  await page.goto('/admin/products');
  await expect(page.getByRole('heading', { level: 1, name: '상품' })).toBeVisible();
  await expect(page.getByRole('link', { name: '환도 수정' })).toBeVisible();

  await page.goto('/admin/orders');
  await expect(page.getByRole('heading', { level: 1, name: '주문' })).toBeVisible();
  await expect(page.getByRole('cell', { name: 'SNB-20261103-0002' })).toBeVisible();
});

/*
 * 서비스 워커를 쓸 수 없는 브라우저(쿠키 차단으로 등록이 거부되는 경우 등)에서도 화면이 비지 않아야 합니다.
 * Mock API는 같은 핸들러를 페이지 안에서 돌려 답합니다(@snb/mocks/browser의 InPageFetch).
 */
// 서비스 워커를 쓸 수 없는 브라우저(사생활 보호 모드 등)를 흉내 냅니다. 이때는 Mock API가 페이지 안에서 직접 답합니다(InPageFetch).
test.describe('서비스 워커 없이', () => {
  test.use({ serviceWorkers: 'block' });

  // 서비스 워커 없이도 주요 흐름이 되는지 봅니다.
  test('오프라인: 목록·상세·장바구니·주문이 페이지 안 Mock API로 뜬다', async ({ page }) => {
    await openAndCheck(page, '/', '검의 회랑');
    await expect(page.getByRole('status').filter({ hasText: '374점 가운데 1–24번째' })).toBeVisible();
    await expect(page.getByText('도검 목록을 불러오지 못했습니다.')).toHaveCount(0);

    await openAndCheck(page, '/swords/uchigatana', '우치가타나');
    await expect(page.getByText('도검 정보를 불러오지 못했습니다')).toHaveCount(0);
    await page.getByRole('button', { name: '장바구니에 담기' }).click();
    await expect(page.getByText('우치가타나 1점을 장바구니에 담았습니다.')).toBeVisible();

    await openAndCheck(page, '/cart', '장바구니');
    await expect(page.getByRole('table', { name: /장바구니에 담은 도검/ })).toContainText('우치가타나');
    await page.goto('/checkout');
    await expect(page.getByRole('heading', { level: 1, name: '주문서' })).toBeVisible();
    await fillCheckout(page);
    await page.getByRole('button', { name: '결제하기' }).click();
    await expect(page).toHaveURL(/\/orders\/SNB-\d{8}-\d{4}$/);
    await expect(page.getByRole('heading', { level: 1, name: '주문이 벽에 새겨졌습니다' })).toBeVisible();
    await expectNoA11yViolations(page);
  });

  test('오프라인: 찜·회원가입이 페이지 안 Mock API로 된다', async ({ page }) => {
    await page.goto('/swords/hwando');
    await page.getByRole('button', { name: '찜하기' }).click();
    await expect(page.getByRole('button', { name: '찜하기' })).toHaveAttribute('aria-pressed', 'true');
    await openAndCheck(page, '/wishlist', '찜 목록');
    await expect(page.getByRole('link', { name: /환도/ })).toBeVisible();

    await page.goto('/signup');
    await page.getByLabel(/^이름/).fill('김가상');
    await page.getByLabel(/^이메일/).fill('no-worker@example.com');
    await page.getByLabel(/^비밀번호 \(/).fill('sword1234');
    await page.getByLabel(/^비밀번호 확인/).fill('sword1234');
    await page.getByRole('button', { name: '가입하기' }).click();
    await expect(page).toHaveURL(/\/account$/);
    await expect(page.getByText('no-worker@example.com')).toBeVisible();
  });

  test('오프라인: 어드민도 페이지 안 Mock API로 로그인하고 상품·주문을 본다', async ({ page }) => {
    await page.goto('/admin/login');
    await page.getByRole('button', { name: '데모 계정으로 로그인' }).click();
    await expect(page.getByRole('heading', { level: 1, name: '대시보드' })).toBeVisible();
    await expect(page.getByText('374', { exact: true })).toBeVisible();
    await page.goto('/admin/products');
    await expect(page.getByRole('link', { name: '환도 수정' })).toBeVisible();
    await page.goto('/admin/orders');
    await expect(page.getByRole('cell', { name: 'SNB-20261103-0002' })).toBeVisible();
  });
});

/*
 * Mock API 자체를 켜지 못한 경우(시드 JSON을 받지 못함): 서버가 시드로 먼저 그린 목록·상세는 지우지 않고,
 * 최신 값을 못 받았다고 알리며 다시 시도할 수 있게 합니다.
 */
// 최악의 경우(Mock API를 아예 켜지 못함)에도 서버가 미리 그린 목록·상세는 남아 있어야 합니다.
test('오프라인: Mock API를 켜지 못해도 서버가 그린 목록·상세가 남고 다시 시도를 알린다', async ({ page }) => {
  await page.route('**/mock-seed.json', (route) => route.abort('internetdisconnected'));
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: '검의 회랑' })).toBeVisible();
  await expect(tiles(page)).toHaveCount(24);

  await page.goto('/swords/ssangsudo');
  await expect(page.getByRole('alert').filter({ hasText: '도검 정보를 불러오지 못했습니다' })).toBeVisible({
    timeout: 20_000,
  });
  await expect(page.getByRole('heading', { level: 1, name: '쌍수도' })).toBeVisible();
  await expect(page.getByRole('img', { name: /쌍수도 상품 사진/ })).toBeVisible();
  await expect(page.getByRole('button', { name: '다시 시도' })).toBeVisible();
  await expectNoA11yViolations(page);
});
