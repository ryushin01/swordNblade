// @snb/domain 패키지의 공개 API입니다. 도메인(업무 규칙) 패키지에는 React도 브라우저 API도 없습니다.
// 타입, 관세·할인 계산, 표시 형식처럼 "어디서나 같은 답이 나와야 하는 규칙"만 모아, 쇼핑몰·어드민·Mock 서버가 함께 씁니다.
// `export *`는 그 파일이 내보내는 것을 모두 다시 내보냅니다.
export * from './auth';
export * from './constants';
export * from './customs';
export * from './discount';
export * from './discount-validation';
export * from './format';
export * from './i18n';
export * from './orders';
export * from './search';
export * from './types';
