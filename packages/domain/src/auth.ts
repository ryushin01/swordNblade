/**
 * 비밀번호 규칙: 8자 이상, 영문과 숫자를 함께. 쇼핑몰 폼과 Mock 서버가 같은 규칙을 씁니다.
 * (?=.*[A-Za-z])는 "어딘가에 영문이 있다", (?=.*\d)는 "어딘가에 숫자가 있다"를 확인하는 전방 탐색입니다.
 */
export const PASSWORD_RULE = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

/**
 * 이메일 규칙: 공백 없이 '무엇@무엇.무엇' 모양인지만 봅니다.
 */
export const EMAIL_RULE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * 비밀번호가 규칙에 맞는지 봅니다.
 */
export const isValidPassword = (password: string): boolean => PASSWORD_RULE.test(password);
/**
 * 이메일이 규칙에 맞는지 봅니다(앞뒤 공백은 무시).
 */
export const isValidEmail = (email: string): boolean => EMAIL_RULE.test(email.trim());
