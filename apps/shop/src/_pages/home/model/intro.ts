/**
 * 첫 화면 인트로를 지나 쇼핑몰에 입장했다는 표시(세션 쿠키, 브라우저를 닫으면 사라짐)의 이름입니다.
 * 서버가 이 쿠키를 읽어, 입장한 적이 있으면 인트로 없이 바로 검의 회랑을 그립니다(다시 올 때 인트로가 비치지 않음).
 * localStorage가 아니라 쿠키인 이유: 쿠키는 요청에 함께 실려 서버가 읽을 수 있기 때문입니다.
 */
export const INTRO_ENTERED_COOKIE = 'snb-intro-entered';

/**
 * 입장 표시를 남깁니다. 쿠키를 쓸 수 없어도 입장은 되고, 다음에 다시 인트로를 볼 뿐입니다.
 */
export function rememberIntroEntered() {
  // 만료일을 주지 않으면 브라우저를 닫을 때 사라지는 세션 쿠키가 됩니다. path=/는 사이트 전체에서 읽히게 합니다.
  document.cookie = `${INTRO_ENTERED_COOKIE}=1; path=/; SameSite=Lax`;
}
