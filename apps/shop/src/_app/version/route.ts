/**
 * 배포된 커밋을 글자로 알려 주는 라우트 핸들러입니다(/version.txt).
 * 배포 후 검사(live-check.yml)가 방금 올린 커밋이 배포되었는지 확인하는 데 씁니다.
 * Cloudflare Pages 정적 배포는 빌드 스크립트가 GIT_COMMIT_SHA에, Vercel은 VERCEL_GIT_COMMIT_SHA에 넣어 줍니다. 둘 다 없으면 'local'입니다.
 */
export function GET() {
  // 앞의 값이 없으면 다음 값을 쓰는 `??`를 이어 붙였습니다.
  return new Response(process.env.GIT_COMMIT_SHA ?? process.env.VERCEL_GIT_COMMIT_SHA ?? 'local', {
    // 글자 응답이고, 캐시하지 말라고(no-store) 알립니다. 캐시되면 옛 커밋이 보일 수 있습니다.
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}
