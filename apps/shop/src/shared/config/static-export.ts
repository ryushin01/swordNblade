/**
 * Cloudflare Pages에 올릴 정적 내보내기(`pnpm build:static`, STATIC_EXPORT=1)로 빌드 중인지 알려 줍니다.
 * 서버 코드(빌드 때 실행되는 코드)에서만 읽습니다.
 *
 * 왜 필요한가요? 정적 내보내기는 "요청을 받는 서버"가 없어서, 요청마다 달라지는 검색 조건·쿠키를 서버가 읽을 수 없습니다.
 * 그래서 그런 화면은 이 값을 보고 "브라우저에서 주소를 읽어 그리는 길"로 갈라집니다.
 */
// 환경 변수는 항상 문자열이므로 '1'과 비교해 불리언으로 바꿉니다.
export const STATIC_EXPORT = process.env.STATIC_EXPORT === '1';
