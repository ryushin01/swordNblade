// 테스트 대상입니다. describe·it·expect는 Vitest 설정(globals)이 전역으로 넣어 주므로 import 없이 씁니다.
import { firstParam } from './first-param';

describe('firstParam', () => {
  it('배열이면 첫 값, 아니면 그대로 돌려준다', () => {
    // 배열·문자열·undefined 세 가지 입력을 모두 확인합니다.
    expect(firstParam(['a', 'b'])).toBe('a');
    expect(firstParam('a')).toBe('a');
    expect(firstParam(undefined)).toBeUndefined();
  });
});
