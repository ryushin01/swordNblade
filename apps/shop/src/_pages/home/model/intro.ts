/**
 * 첫 화면 인트로를 지나 쇼핑몰에 입장했다는 표시(세션 쿠키, 브라우저를 닫으면 사라짐).
 * 서버가 이 쿠키를 읽어, 입장한 적이 있으면 인트로 없이 바로 검의 회랑을 그립니다(다시 올 때 인트로가 비치지 않음).
 */
export const INTRO_ENTERED_COOKIE = 'snb-intro-entered';

/** 입장 표시를 남깁니다. 쿠키를 쓸 수 없어도 입장은 되고, 다음에 다시 인트로를 볼 뿐입니다. */
export function rememberIntroEntered() {
  document.cookie = `${INTRO_ENTERED_COOKIE}=1; path=/; SameSite=Lax`;
}
