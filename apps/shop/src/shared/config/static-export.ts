/**
 * Cloudflare Pages에 올릴 정적 내보내기(`pnpm build:static`, STATIC_EXPORT=1)로 빌드 중인지 알립니다. 서버 코드(빌드 때 실행)에서만 읽습니다.
 * 정적 내보내기에서는 요청마다 달라지는 검색 조건·쿠키를 서버가 읽을 수 없어, 그런 화면은 브라우저에서 주소를 읽어 그립니다.
 */
export const STATIC_EXPORT = process.env.STATIC_EXPORT === '1';
