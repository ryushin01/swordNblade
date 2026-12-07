// Sentry에서 쓰는 함수만 다시 내보냅니다.
// 쓰는 함수만 내보내야 번들러가 리플레이·피드백 같은 안 쓰는 기능을 번들에서 뺍니다(트리 셰이킹).
export { captureException, captureMessage, init, withScope } from '@sentry/browser';
