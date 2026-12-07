// Playwright의 테스트·단언 함수와 페이지 타입입니다.
import { expect, type Page, test } from '@playwright/test';

// 공통 도우미입니다.
import { expectNoA11yViolations, resetStorageEachTest } from './support';

// 테스트마다 저장소를 비우고 시작합니다.
resetStorageEachTest();

// 머리글 영역을 찾는 작은 함수입니다. 같은 이름의 링크가 본문에도 있을 때 머리글의 것만 고르려고 씁니다.
const header = (page: Page) => page.getByRole('banner');

// 회원의 전체 여정을 한 테스트로 따라갑니다. E2E는 이렇게 "사용자가 실제로 하는 긴 흐름"을 확인합니다.
test('회원가입 → 주문서 자동 채우기 → 내 계정에서 주문 확인 → 로그아웃 → 다시 로그인', async ({ page }) => {
  await page.goto('/');
  await header(page).getByRole('link', { name: '로그인' }).click();
  await expect(page.getByRole('heading', { level: 1, name: '로그인' })).toBeVisible();
  await page.getByRole('link', { name: /회원가입/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: '회원가입' })).toBeVisible();

  // 빈 채로 보내면 오류 요약으로 초점이 갑니다.
  await page.getByRole('button', { name: '가입하기' }).click();
  await expect(page.getByRole('alert').filter({ hasText: '입력 내용을 확인해 주세요.' })).toBeFocused();
  await expectNoA11yViolations(page);

  // 가입 폼을 채워 가입합니다.
  await page.getByLabel(/^이름/).fill('김가상');
  await page.getByLabel(/^이메일/).fill('member@example.com');
  await page.getByLabel(/^비밀번호 \(/).fill('sword1234');
  await page.getByLabel(/^비밀번호 확인/).fill('sword1234');
  await page.getByRole('button', { name: '가입하기' }).click();

  // 가입하면 내 계정으로 가고, 머리글의 링크가 '내 계정'으로 바뀝니다.
  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByText('member@example.com')).toBeVisible();
  await expect(page.getByText('아직 주문이 없습니다.')).toBeVisible();
  await expect(header(page).getByRole('link', { name: '내 계정' })).toBeVisible();
  // 화면 전환 직후에는 문서 제목이 잠시 비어 있으므로 바뀐 뒤에 검사합니다.
  await expect(page).toHaveTitle(/내 계정/);
  await expectNoA11yViolations(page);

  // 도검을 담고 주문서로 갑니다.
  await page.goto('/swords/uchigatana');
  await page.getByRole('button', { name: '장바구니에 담기' }).click();
  await expect(page.getByRole('link', { name: /장바구니\s*1점/ })).toBeVisible();
  await page.goto('/checkout');
  // 이름과 이메일이 회원 정보로 미리 채워져 있어야 합니다.
  await expect(page.getByLabel(/^받는 분/)).toHaveValue('김가상');
  await expect(page.getByLabel(/^이메일/)).toHaveValue('member@example.com');
  await page.getByLabel(/^연락처/).fill('010-0000-0000');
  await page.getByLabel(/^우편번호/).fill('03000');
  await page.getByLabel(/^주소/).fill('서울특별시 종로구 가상로 1');
  await page.getByRole('radio', { name: /신용카드/ }).check();
  await page.getByRole('checkbox', { name: /허가를 받았거나/ }).check();
  await page.getByRole('button', { name: '결제하기' }).click();
  // 주문이 끝나면 주문번호가 든 주소로 갑니다. 주소에서 주문번호를 꺼내 둡니다.
  await expect(page).toHaveURL(/\/orders\/(SNB-\d{8}-\d{4})$/);
  const orderId = new URL(page.url()).pathname.split('/').pop()!;

  // 내 계정의 주문 목록에 방금 주문이 보입니다.
  await header(page).getByRole('link', { name: '내 계정' }).click();
  await expect(page.getByRole('link', { name: `${orderId} 주문 보기` })).toBeVisible();

  // 로그아웃하면 첫 화면으로 가고 머리글이 '로그인'으로 돌아옵니다.
  await page.getByRole('button', { name: '로그아웃' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(header(page).getByRole('link', { name: '로그인' })).toBeVisible();

  // 로그인하지 않은 채 내 계정을 열면 로그인으로 안내하고, 로그인 뒤 돌아옵니다.
  await page.goto('/account');
  await expect(page.getByText('내 계정을 보려면 로그인해 주세요.')).toBeVisible();
  await page.getByRole('main').getByRole('link', { name: '로그인' }).click();
  await page.getByLabel(/^이메일/).fill('member@example.com');
  // 틀린 비밀번호로는 안내가 뜨고, 맞는 비밀번호로는 내 계정으로 돌아와 주문이 다시 보입니다.
  await page.getByLabel(/^비밀번호 \(/).fill('wrong1234');
  await page.getByRole('button', { name: '로그인' }).click();
  await expect(page.getByRole('alert').filter({ hasText: '이메일 또는 비밀번호가 맞지 않습니다.' })).toBeFocused();
  await page.getByLabel(/^비밀번호 \(/).fill('sword1234');
  await page.getByRole('button', { name: '로그인' }).click();
  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByRole('link', { name: `${orderId} 주문 보기` })).toBeVisible();
});

// 보안: 로그인 뒤 돌아갈 주소(next)로 외부 사이트를 넣어도 따라가지 않는지 봅니다(오픈 리디렉트 방지).
test('로그인 뒤 돌아갈 주소는 사이트 안 주소만 따른다', async ({ page, baseURL }) => {
  await page.goto('/signup');
  await page.getByLabel(/^이름/).fill('김가상');
  await page.getByLabel(/^이메일/).fill('next@example.com');
  await page.getByLabel(/^비밀번호 \(/).fill('sword1234');
  await page.getByLabel(/^비밀번호 확인/).fill('sword1234');
  await page.getByRole('button', { name: '가입하기' }).click();
  await expect(page).toHaveURL(/\/account$/);
  await page.getByRole('button', { name: '로그아웃' }).click();
  await expect(page).toHaveURL(/\/$/);

  // next에 외부 주소(//evil.example.com)를 넣고 로그인합니다.
  await page.goto('/login?next=//evil.example.com');
  await page.getByLabel(/^이메일/).fill('next@example.com');
  await page.getByLabel(/^비밀번호 \(/).fill('sword1234');
  await page.getByRole('button', { name: '로그인' }).click();
  // 로컬과 운영 주소 어디서 돌려도, 외부 주소가 아닌 같은 사이트의 /account로 와야 합니다.
  await expect(page).toHaveURL(new URL('/account', baseURL!).href);

  await page.getByRole('button', { name: '로그아웃' }).click();
  // 사이트 안 주소(/cart)는 그대로 따릅니다.
  await page.goto('/login?next=/cart');
  await page.getByLabel(/^이메일/).fill('next@example.com');
  await page.getByLabel(/^비밀번호 \(/).fill('sword1234');
  await page.getByRole('button', { name: '로그인' }).click();
  await expect(page).toHaveURL(/\/cart$/);
});

// 가입까지 하는 도우미입니다. 아래 테스트들이 함께 씁니다.
const signUp = async (page: Page, email: string) => {
  await page.goto('/signup');
  await page.getByLabel(/^이름/).fill('김가상');
  await page.getByLabel(/^이메일/).fill(email);
  await page.getByLabel(/^비밀번호 \(/).fill('sword1234');
  await page.getByLabel(/^비밀번호 확인/).fill('sword1234');
  await page.getByRole('button', { name: '가입하기' }).click();
  await expect(page).toHaveURL(/\/account$/);
};

test('찜 목록은 계정에 남는다: 로그아웃하면 비고, 다시 로그인하면 돌아온다', async ({ page }) => {
  // 가입하고 도검을 찜합니다. 찜이 계정에 저장되는 요청(PUT)이 끝날 때까지 기다립니다.
  await signUp(page, 'wish@example.com');
  await header(page).getByRole('link', { name: '내 계정' }).waitFor();
  await page.goto('/swords/ssangsudo');
  // waitForResponse를 "누르기 전에" 걸어 두어야 응답을 놓치지 않습니다.
  const saved = page.waitForResponse((r) => r.url().endsWith('/api/me/wishlist') && r.request().method() === 'PUT');
  await page.getByRole('button', { name: '찜하기' }).click();
  await saved;

  // 로그아웃하면 이 브라우저의 찜이 비워지고,
  await header(page).getByRole('link', { name: '내 계정' }).click();
  await page.getByRole('button', { name: '로그아웃' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(header(page).getByRole('link', { name: /찜 목록\s*0점/ })).toBeVisible();

  // 다시 로그인하면 계정의 찜이 돌아옵니다.
  await page.goto('/login');
  await page.getByLabel(/^이메일/).fill('wish@example.com');
  await page.getByLabel(/^비밀번호 \(/).fill('sword1234');
  await page.getByRole('button', { name: '로그인' }).click();
  await expect(page).toHaveURL(/\/account$/);
  await expect(header(page).getByRole('link', { name: /찜 목록\s*1점/ })).toBeVisible();
});

test('내 주문 취소: 한 번 더 확인하고, 취소하면 재고가 돌아온다', async ({ page }) => {
  // 가입하고 주문한 뒤, 재고가 줄었는지 확인합니다.
  await signUp(page, 'cancel@example.com');
  // '남은 수량 n점' 글자를 가리키는 로케이터입니다. 로케이터는 "찾는 방법"이라 화면이 바뀌어도 다시 찾습니다.
  const stockText = page.getByText(/남은 수량 \d+점/);
  await page.goto('/swords/uchigatana');
  const before = await stockText.innerText();
  await page.getByRole('button', { name: '장바구니에 담기' }).click();
  await expect(page.getByRole('link', { name: /장바구니\s*1점/ })).toBeVisible();
  await page.goto('/checkout');
  await expect(page.getByLabel(/^받는 분/)).toHaveValue('김가상');
  await page.getByLabel(/^연락처/).fill('010-0000-0000');
  await page.getByLabel(/^우편번호/).fill('03000');
  await page.getByLabel(/^주소/).fill('서울특별시 종로구 가상로 1');
  await page.getByRole('radio', { name: /신용카드/ }).check();
  await page.getByRole('checkbox', { name: /허가를 받았거나/ }).check();
  await page.getByRole('button', { name: '결제하기' }).click();
  await expect(page).toHaveURL(/\/orders\/SNB-/);

  await page.goto('/swords/uchigatana');
  await expect(stockText).not.toHaveText(before);

  // 내 계정에서 주문을 취소합니다. 확인 버튼으로 초점이 가고, 취소 뒤에는 '내 주문' 제목으로 초점이 갑니다.
  await page.goto('/account');
  await page.getByRole('button', { name: '주문 취소' }).click();
  await expect(page.getByRole('button', { name: '취소 확정' })).toBeFocused();
  await expectNoA11yViolations(page);
  await page.getByRole('button', { name: '취소 확정' }).click();
  await expect(page.getByRole('button', { name: '주문 취소' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: '내 주문' })).toBeFocused();

  // 재고가 주문 전 값으로 돌아왔는지 봅니다.
  await page.goto('/swords/uchigatana');
  await expect(stockText).toHaveText(before);
});

test('구매 후기와 프로필 사진: 산 회원만 쓰고, 사진이 원형으로 보인다', async ({ page }) => {
  // 가입하고 프로필 사진을 올립니다. 2×2 픽셀짜리 PNG를 글자(base64)로 직접 넣습니다.
  await signUp(page, 'review@example.com');
  await page.getByLabel('프로필 사진').setInputFiles({
    name: 'me.png',
    mimeType: 'image/png',
    buffer: Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAEklEQVR4nGP4z8DwHwyBDBgAAH7lB/m0mfTcAAAAAElFTkSuQmCC',
      'base64',
    ),
  });
  await expect(page.getByRole('button', { name: '사진 지우기' })).toBeVisible();

  // 사지 않은 도검에는 후기를 쓸 수 없다는 안내가 보입니다.
  await page.goto('/swords/uchigatana');
  await expect(page.getByText('이 도검을 구매하면 후기를 쓸 수 있습니다.')).toBeVisible();
  // 주문한 뒤 다시 상세로 옵니다.
  await page.getByRole('button', { name: '장바구니에 담기' }).click();
  await expect(page.getByRole('link', { name: /장바구니\s*1점/ })).toBeVisible();
  await page.goto('/checkout');
  await expect(page.getByLabel(/^받는 분/)).toHaveValue('김가상');
  await page.getByLabel(/^연락처/).fill('010-0000-0000');
  await page.getByLabel(/^우편번호/).fill('03000');
  await page.getByLabel(/^주소/).fill('서울특별시 종로구 가상로 1');
  await page.getByRole('radio', { name: /신용카드/ }).check();
  await page.getByRole('checkbox', { name: /허가를 받았거나/ }).check();
  await page.getByRole('button', { name: '결제하기' }).click();
  await expect(page).toHaveURL(/\/orders\/SNB-/);

  await page.goto('/swords/uchigatana');
  // 후기 구역 안에서만 찾습니다.
  const section = page.getByRole('region', { name: /구매 후기/ });
  await section.getByRole('button', { name: '후기 등록' }).click();
  // 오류는 틀린 칸(별점 묶음)에 이어 읽히고, 첫 별점으로 초점이 갑니다.
  await expect(section.getByRole('group', { name: '별점' })).toHaveAccessibleDescription('별점을 골라 주세요.');
  await expect(section.getByRole('radio', { name: '5점' })).toBeFocused();
  // 별점과 글을 채워 등록합니다.
  await section.getByRole('radio', { name: '5점' }).check();
  await section.getByLabel('후기 내용').fill('균형이 좋고 손잡이 감기가 단단합니다.');
  await section.getByRole('button', { name: '후기 등록' }).click();

  // 후기가 보이고, 이름은 가운데를 가린 모양(김*상)이며, 이미 썼다는 안내로 바뀝니다.
  await expect(section.getByText('균형이 좋고 손잡이 감기가 단단합니다.')).toBeVisible();
  await expect(section.getByText('김*상')).toBeVisible();
  await expect(section.getByText('이 도검의 후기를 이미 썼습니다.')).toBeVisible();
  // 후기 옆 프로필 사진이 원형이고 실제로 불러와졌는지(naturalWidth > 0) 봅니다.
  const avatar = section.getByRole('listitem').locator('img');
  await expect(avatar).toHaveClass(/rounded-full/);
  await expect.poll(() => avatar.evaluate((node: HTMLImageElement) => node.naturalWidth)).toBeGreaterThan(0);
  await expectNoA11yViolations(page);
});
