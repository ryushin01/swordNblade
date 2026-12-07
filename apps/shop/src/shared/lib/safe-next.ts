/**
 * 로그인 뒤 돌아갈 주소를 검사합니다. 다른 사이트로 빠져나가지 않도록 '/'로 시작하는 내부 경로만 받습니다.
 * ('//evil.com' 같은 프로토콜 상대 주소와 '/\\' 우회도 막습니다. 이런 공격을 "오픈 리디렉트"라고 부릅니다.)
 * 주소창의 ?next= 값은 누구나 바꿀 수 있는 "외부 입력"이라 믿지 않고 검사합니다.
 */
export function safeNextPath(value: string | null | undefined, fallback = '/account'): string {
  // 값이 없거나 '/'로 시작하지 않으면(https://… 등) 기본 주소로 돌립니다.
  if (!value || !value.startsWith('/')) return fallback;
  // 브라우저는 주소의 탭과 줄바꿈을 지우고 해석하므로, 지운 모양으로 검사합니다('/\t/evil.com' 우회 방지).
  const normalized = value.replace(/[\t\n\r]/g, '');
  // '//' 또는 '/\'로 시작하면 브라우저가 다른 사이트 주소로 해석하므로 막습니다.
  if (normalized.startsWith('//') || normalized.startsWith('/\\')) return fallback;
  // 검사를 통과한 내부 경로는 받은 그대로 돌려줍니다.
  return value;
}
