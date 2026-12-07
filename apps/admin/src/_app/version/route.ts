/**
 * 배포된 커밋을 글자로 알려 줍니다(/admin/version.txt). 배포 후 검사(live-check.yml)가 방금 올린 커밋이 배포되었는지 확인하는 데 씁니다.
 * Cloudflare Pages 정적 배포는 빌드 스크립트가 GIT_COMMIT_SHA에, Vercel은 VERCEL_GIT_COMMIT_SHA에 넣어 줍니다. 둘 다 없으면 'local'입니다.
 */
export function GET() {
  return new Response(process.env.GIT_COMMIT_SHA ?? process.env.VERCEL_GIT_COMMIT_SHA ?? 'local', {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}
