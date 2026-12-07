/**
 * 주소의 같은 이름 값이 반복되면(?q=a&q=b) Next.js는 배열을 줍니다. 그럴 때 첫 값만 꺼내 씁니다.
 * 화면 코드가 "문자열 하나"만 다루면 되도록 입력 모양을 미리 정리하는 작은 도우미입니다.
 */
export const firstParam = (value: string | string[] | undefined): string | undefined =>
  // 배열이면 첫 원소를, 아니면(문자열 또는 undefined) 받은 값을 그대로 돌려줍니다.
  Array.isArray(value) ? value[0] : value;
