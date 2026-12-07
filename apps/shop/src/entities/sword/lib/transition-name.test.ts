// 테스트 도구입니다.
import { describe, expect, it } from 'vitest';

// 검사할 함수입니다.
import { swordTransitionName } from './transition-name';

describe('swordTransitionName', () => {
  it('영문 주소는 머리말만 붙인다', () => {
    expect(swordTransitionName('ssangsudo')).toBe('sword-ssangsudo');
    expect(swordTransitionName('fusion-swords_2')).toBe('sword-fusion-swords_2');
  });

  it('CSS 식별자에 쓸 수 없는 글자(한글·공백·점)는 코드 번호로 바꾼다', () => {
    // 어드민에서 만든 도검의 주소에는 무엇이든 올 수 있습니다.
    const name = swordTransitionName('새 검 1.5');
    expect(name).toMatch(/^sword-[a-zA-Z0-9_-]+$/);
    // 서로 다른 주소는 서로 다른 이름이 됩니다.
    expect(swordTransitionName('새 검 2')).not.toBe(name);
  });
});
