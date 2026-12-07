/**
 * 목록 카드의 부조와 상세 화면의 큰 부조를 잇는 화면 전환 이름입니다. 두 화면에 같은 이름의 `<ViewTransition>`이 있으면
 * 브라우저가 "같은 물건"으로 보고 카드의 부조를 상세의 부조 자리로 옮겨 가며 키웁니다.
 *
 * 이름은 CSS 식별자여야 하므로 영문·숫자·줄표·밑줄 말고는 코드 번호로 바꿉니다(어드민에서 만든 도검의 주소에는 한글도 올 수 있음).
 */
export function swordTransitionName(slug: string): string {
  // 글자 하나씩 보며 식별자에 쓸 수 없는 글자를 `_코드번호`로 바꿉니다.
  const safe = slug.replace(/[^a-zA-Z0-9_-]/g, (char) => `_${char.codePointAt(0)?.toString(16)}`);
  // 숫자로 시작하는 식별자는 쓸 수 없어 앞에 고정된 머리말을 붙입니다.
  return `sword-${safe}`;
}
