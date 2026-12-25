# 배포 가이드

swordNblade의 배포와 되돌리는 방법을 짧게 정리한 문서입니다. 정적 내보내기·`_redirects`·`_headers`·CI 작업과 Vercel로 되돌리는 방법 등 자세한 내용은 [`ci-deploy.md`](ci-deploy.md)에 있습니다.

## 배포

- **배포처**: Cloudflare Pages 정적 배포. 프로젝트 `swordnblade-ryushin01`(쇼핑몰 + `/admin` 어드민 + Storybook), `swordnblade-admin-ryushin01`(어드민 단독)
- **운영 주소**: https://swordnblade-ryushin01.pages.dev/ · 어드민 단독 https://swordnblade-admin-ryushin01.pages.dev/
- **언제**: `main`에 병합되면 `.github/workflows/deploy.yml`이 `pnpm deploy:cf`(= `pnpm build:static` → `wrangler pages deploy`)로 올립니다. 저장소 시크릿 `CLOUDFLARE_API_TOKEN`·`CLOUDFLARE_ACCOUNT_ID`가 없으면 무엇이 없는지 알리고 실패합니다. GitHub `production` 환경은 `main`에서만 쓸 수 있습니다. 손 실행(Run workflow)도 `main`에서만 배포하고, 올린 뒤 쇼핑몰·어드민 `/version.txt`가 그 커밋인지 워크플로가 확인합니다.
- **병합 관문**: `main` 필수 검사는 `Lint · Format · Typecheck · Test`와 `E2E 결과`(쇼핑몰·어드민 E2E를 모은 작업, 해당 앱이 바뀌었을 때만 E2E 성공이 필요)입니다.
- **배포 뒤 확인**: 운영 주소가 200인지 보고, 필요하면 `live-check.yml`을 손으로 실행(Run workflow)합니다.

## 운영 장애 때 되돌리는 방법

배포 뒤 운영 주소가 응답하지 않거나 5xx면, 원인을 고치기 전에 먼저 직전 정상 배포로 되돌립니다(코드 제로 무인 순환의 자동 롤백도 이 순서를 따릅니다).

1. **대시보드에서 되돌리기(가장 빠름)**: Cloudflare 대시보드 → Workers & Pages → `swordnblade-ryushin01` → Deployments → 되돌릴 운영 배포의 점 세 개 메뉴 → **Rollback to this deployment** → 확인. 30일이 지난 배포는 지워질 수 있습니다(최근 100개와 지금 운영 배포는 남음). 미리 보기 배포는 대상이 아닙니다.
2. **직전 정상 태그를 다시 배포하기(명령)**: 직전 릴리스 태그를 받아 같은 명령으로 올립니다.
   ```bash
   git fetch --tags
   git switch --detach v<직전 정상 버전>
   pnpm install --frozen-lockfile
   pnpm deploy:cf   # wrangler OAuth 또는 CLOUDFLARE_API_TOKEN 필요
   ```
3. 되돌린 뒤 운영 주소가 200인지 확인하고, 원인을 고치는 PR을 따로 올립니다. `main`에 이미 들어간 잘못된 변경은 PR의 **Revert** 단추로 되돌립니다.
