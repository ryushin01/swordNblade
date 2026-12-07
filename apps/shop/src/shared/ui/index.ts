// shared/ui의 공개 API입니다. 도메인(도검·주문)을 모르는, 어디서나 쓸 수 있는 화면 조각만 모았습니다.
//
// Avatar: 원형 프로필 사진(없으면 이름 첫 글자).
export { Avatar } from './avatar';
// BladeEmblem: 큰 칼날 표식.
export { BladeEmblem } from './blade-emblem';
// Button·buttonVariants: shadcn/ui 버튼과 그 클래스 조합 함수.
export { Button, buttonVariants } from './button';
// ErrorSummary: 폼 제출 오류 요약, useErrorFocus: 요약으로 초점을 옮기는 훅, useFormErrors: 폼 오류 상태를 묶은 훅.
export { ErrorSummary, useErrorFocus, useFormErrors } from './error-summary';
// TextField: 레이블·도움말·오류가 연결된 입력 칸.
export { TextField } from './form-field';
// LiveTotal: 합계가 바뀌면 화면 낭독기에 알리는 숨은 영역.
export { LiveTotal } from './live-total';
// OrnamentHeading: 구역 작은 제목.
export { OrnamentHeading } from './ornament-heading';
// PasswordField: 보기 버튼이 달린 비밀번호 칸.
export { PasswordField } from './password-field';
// PriceTag: 금액(할인 중이면 정가·할인가·할인율).
export { PriceTag } from './price-tag';
// selectClassName: 셀렉트 공통 클래스.
export { selectClassName } from './select';
// Toaster: 화면 구석에 잠깐 뜨는 알림(토스트)을 그리는 자리.
export { Toaster } from './sonner';
// Wordmark: 글자 로고.
export { Wordmark } from './wordmark';
