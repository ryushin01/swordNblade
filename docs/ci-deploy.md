# CI · 배포

## GitHub Actions (`.github/workflows/ci.yml`)

`main` 푸시와 PR마다 실행합니다. 서로 기다릴 필요 없는 검사는 작업을 나눠 동시에 돌립니다. 작업마다 같은 설치 단계는 `.github/actions/setup`(pnpm·Node 준비, `pnpm install --frozen-lockfile`)으로 묶었습니다.

| 작업 | 내용 | 기다리는 작업 |
| --- | --- | --- |
| 바뀐 파일 분류 | 바뀐 파일이 모두 Markdown(`*.md`)인지, Turborepo `--affected`로 쇼핑몰·어드민이 영향받는지 확인 | - |
| Lint · Format · Typecheck · Test | `pnpm check quality`: `pnpm lint`(ESLint + Steiger FSD 규칙), `pnpm format:check`, `pnpm typecheck`, `pnpm test:coverage`, 커버리지 표 | 분류 |
| Storybook | Chromium 설치 후 `pnpm test:storybook`(모든 스토리 렌더링 + axe) | 분류 |
| Build · Size | `pnpm build`(두 앱, Storybook 포함), 쇼핑몰 `size`. 빌드 결과물(`.next`, `public/storybook`)을 `build.tar` 하나로 올림 | 분류 |
| E2E (쇼핑몰 1/3~3/3) · E2E (어드민) | 빌드 결과물을 받아 각 앱 E2E(프로덕션 빌드, 데스크톱·모바일, axe, 두 앱 데이터 공유). 쇼핑몰은 3조각으로 나눠 동시에 돌림 | 빌드 |
| 시각 회귀 | 빌드 결과물을 받아 Playwright Docker 이미지 안에서 기준 이미지와 비교. 손으로 돌릴 때 `update-snapshots`를 켜면 기준 이미지를 결과물로 올림 | 빌드 |
| Lighthouse | 빌드 결과물을 받아 쇼핑몰 `lhci` | 빌드 |

- 작업마다 `pnpm check <단계>`(`scripts/check.mjs`)를 부르므로 로컬에서도 같은 명령으로 같은 검사를 돌립니다([개발 가이드](DEVELOPMENT.md#ci와-pnpm-check-1162)).
- `main` 브랜치 보호의 필수 상태 검사는 `Lint · Format · Typecheck · Test`와 `E2E 결과`(쇼핑몰·어드민 E2E를 모은 작업, 해당 앱이 바뀌었을 때만 E2E 성공이 필요)이고 관리자에게도 적용됩니다(2026-12-25 `gh api repos/ryushin01/swordNblade/branches/main/protection`으로 확인). 두 작업은 문서만 바뀐 PR에서도 돌므로 문서 PR이 막히지 않습니다. 작업 이름을 바꾸면 보호 규칙의 검사 이름도 함께 바꿔야 병합이 막히지 않습니다.
- CI는 `ADMIN_ORIGIN=http://localhost:3102`로 빌드해, 쇼핑몰의 `/admin`이 로컬 어드민 서버로 넘어가게 합니다.
- 빌드 시간: 같은 브랜치의 이전 실행은 취소(`concurrency`), 바뀐 파일이 모두 Markdown이면 브라우저 검사(Storybook·E2E·시각 회귀·Lighthouse)를 건너뜀(코드·설정·데이터·이미지가 하나라도 바뀌면 전체 검사), PR은 Turborepo `--affected`로 바뀐 패키지만 린트·타입·테스트·스토리 검사, 쇼핑몰이 영향받지 않으면 쇼핑몰 E2E·Lighthouse를, 어드민이 영향받지 않으면 어드민 E2E를 건너뜀. 빌드는 한 번 하고 결과물(`build.tar`)을 E2E·시각 회귀·Lighthouse가 다시 씁니다. 쇼핑몰 E2E는 3조각으로 나눠 동시에 돌립니다.
- 캐시(모두 GitHub 캐시, 토큰이 필요한 Turborepo 원격 캐시는 쓰지 않음): pnpm 저장소(`setup-node`), `.turbo/cache`(작업별, PR은 main의 캐시를 읽음), `.next/cache`, Playwright 브라우저(`~/.cache/ms-playwright`, 버전별. 캐시가 있으면 시스템 의존성만 설치).
- 리포트: E2E·시각 회귀는 실패할 때만 HTML 리포트와 `test-results`(추적·차이 이미지)를, Lighthouse는 `.lighthouseci`를 올립니다(보관 7일).
- pnpm 12는 허용하지 않은 의존성의 빌드 스크립트가 있으면 CI 설치를 실패로 끝냅니다. 빌드 스크립트가 필요한 의존성(지금은 `esbuild`)은 `pnpm approve-builds <패키지>`로 `pnpm-workspace.yaml`의 `allowBuilds`에 넣습니다.

## Cloudflare Pages (정적 배포)

2026-12-06에 Vercel 팀(`ryushin0s-projects`)이 무료 사용량 초과로 일시 중지되어(2027-01-05까지) Cloudflare Pages로 옮겼습니다. 쇼핑몰·어드민은 서버 기능이 없고 Mock API가 브라우저에서 돌아, Next.js 정적 내보내기(`output: 'export'`)로 정적 파일만 올립니다. 서버가 없으므로 Workers 무료 한도(요청당 CPU 10ms)와 무관합니다.

| 프로젝트 | 올리는 폴더 | 주소 |
|---|---|---|
| `swordnblade-ryushin01` | `dist/shop` (쇼핑몰 + `/admin` 어드민 + Storybook) | https://swordnblade-ryushin01.pages.dev/ (영어 `/en`, 어드민 `/admin`) |
| `swordnblade-admin-ryushin01` | `dist/admin` (어드민만) | https://swordnblade-admin-ryushin01.pages.dev (`/`는 `/admin`으로 이동) |

- 쇼핑몰과 어드민은 같은 출처에서 열려야 Mock 데이터·서비스 워커를 함께 쓰므로, 쇼핑몰 프로젝트가 어드민 파일을 `/admin` 아래에 함께 올립니다(예전 multi-zones `rewrites` 대신). 어드민 단독 주소는 출처가 달라 쇼핑몰과 데이터를 공유하지 않습니다.
- `pnpm build:static`(`scripts/build-static.mjs`)이 Storybook과 두 앱을 `STATIC_EXPORT=1`로 빌드해 `dist/`를 만듭니다. `STATIC_EXPORT`를 켜지 않은 `pnpm build`는 지금까지처럼 Next 서버(`next start`)용이라 CI·E2E가 그대로 씁니다.
- 정적 호스팅에는 서버·미들웨어가 없어 다음과 같이 바꿨습니다.
  - 한국어(`/`)는 빌드가 만든 `/ko` 파일을 루트로 옮겨 냅니다(영어는 `/en`).
  - 검색 조건(`?category=&q=`·`?next=`·`?a=&b=`)과 입장 쿠키는 브라우저가 읽어 그립니다(`StaticHome` 등).
  - 미리 알 수 없는 주소(`/orders/<번호>`, `/admin/products/<번호>`)는 자리표시 화면(`…/_`) 하나만 만들고 `_redirects`의 재작성(200)이 모든 번호를 그 화면으로 보내며, 화면이 주소에서 번호를 읽습니다(`useRouteId`).
  - 없는 주소는 언어별 `404.html`로 답합니다.
- 헤더·재작성 규칙은 `scripts/build-static.mjs`가 `_headers`·`_redirects`로 씁니다. 보안 헤더는 `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: SAMEORIGIN`, `Content-Security-Policy`(`frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none'`), `Permissions-Policy`(카메라·마이크·위치·결제·USB 끔)로 `next.config.ts`와 같습니다. CSP의 `script-src`는 Next 인라인 스크립트 때문에 두지 않습니다. 어드민의 서비스 워커에는 `Service-Worker-Allowed: /admin`을 붙입니다.
- 어드민은 `robots: noindex`로 검색 노출을 막습니다. 환경 변수·비밀값은 없습니다(`NEXT_TELEMETRY_DISABLED=1`뿐).

### 배포 방법

`main`에 푸시(병합)되면 `.github/workflows/deploy.yml`이 같은 명령을 돕니다. 저장소 시크릿 `CLOUDFLARE_API_TOKEN`(Pages 편집 권한)·`CLOUDFLARE_ACCOUNT_ID`를 쓰고, 없으면 무엇이 없는지 알리고 실패합니다. GitHub `production` 환경은 `main`에서만 쓸 수 있습니다. 올린 뒤에는 쇼핑몰·어드민 `/version.txt`가 그 커밋인지 2분 동안 확인하고, 아니면 실패합니다. 손으로 올릴 때는 Actions에서 Deploy를 `main`으로 실행하거나(다른 브랜치를 고르면 배포 작업이 건너뛰어짐), 이 Mac의 깨끗한 `main` 체크아웃에서 `wrangler login`(OAuth)으로:

```bash
pnpm install --frozen-lockfile
pnpm deploy:cf   # = pnpm build:static && pnpm deploy:cf:shop && pnpm deploy:cf:admin
```

- Pages 프로젝트를 처음 만들 때는 `wrangler pages project create`가 아니라 Cloudflare API(`POST /accounts/<계정 ID>/pages/projects`, 본문 `{"name":"…","production_branch":"main"}`)로 만듭니다.
- 배포 뒤에는 `curl https://swordnblade-ryushin01.pages.dev/version.txt`(빌드한 커밋 `GIT_COMMIT_SHA`)와 `/admin/version.txt`가 병합 커밋인지, 쇼핑몰·`/en`·`/admin`·`/storybook/`·`/admin/storybook/`이 200인지 확인합니다.

### Vercel로 되돌리는 방법 (2027-01-05 이후)

- 마지막 Vercel 판은 태그 `v1.17.2`(`vercel.json`, `scripts/vercel-ignore.sh` 포함)입니다. 급하면 그 태그를 Vercel에서 다시 배포합니다.
- 최신 코드를 Vercel(서버 모드)로 올리려면: Vercel 팀 재개를 확인하고, 프로젝트 `swordnblade`(Root `apps/shop`)·`swordnblade-admin`(Root `apps/admin`)을 `main`에 연결합니다. `STATIC_EXPORT`를 주지 않으면 앱이 지금까지처럼 Next 서버(SSR·미들웨어·`headers`·`rewrites`)로 빌드됩니다. 쇼핑몰 프로젝트에 환경 변수 `ADMIN_ORIGIN=https://swordnblade-admin-ryushin01.vercel.app`(어드민 배포 주소)과 `NEXT_PUBLIC_SITE_URL`(운영 주소)을 넣고, `v1.17.2`의 `apps/*/vercel.json`과 `scripts/vercel-ignore.sh`를 다시 가져옵니다(PR 미리보기 끄기·빌드 건너뛰기).
- 되돌린 뒤에는 `.github/workflows/live-check.yml`의 `LIVE_URL`과 이 문서의 주소를 바꿉니다.

## 배포 후 검사 (`.github/workflows/live-check.yml`)

`deploy.yml`은 올린 뒤 `/version.txt`만 확인하고, 이 워크플로가 실제 사이트에 E2E까지 돌립니다. 배포가 끝나기를 기다리지 않으므로 `main` 푸시로는 돌지 않습니다. 배포가 끝난 뒤(`gh run list -w deploy.yml`로 확인) Actions에서 **Run workflow**를 눌러 실제 사이트에 같은 E2E를 돌립니다.

1. 두 앱의 `/version.txt`(빌드한 커밋, `GIT_COMMIT_SHA`)가 실행한 커밋과 같은지 확인합니다.
2. `E2E_BASE_URL=https://swordnblade-ryushin01.pages.dev`로 쇼핑몰·어드민 E2E를 실행합니다.

정적 배포는 서버가 없어 서버가 그리는 검사(예: 서버 응답 헤더 일부, 없는 도검 404의 상태 코드)는 정적 호스팅 방식에 맞게 다릅니다. 손으로 돌릴 때는 다음을 실행합니다.

```bash
E2E_BASE_URL=https://swordnblade-ryushin01.pages.dev pnpm --filter @snb/shop e2e
E2E_BASE_URL=https://swordnblade-ryushin01.pages.dev pnpm --filter @snb/admin e2e
```

## Dependabot (`.github/dependabot.yml`)

- npm: 매주 월요일, 같은 메이저 안의 패치·마이너만, 출시 후 14일이 지난 버전만 제안합니다. 운영·개발 의존성을 나눠 PR 하나씩 엽니다.
- TypeScript는 6.1 이상, `@types/node`는 23 이상을 제안하지 않습니다.
- Playwright(`@playwright/test`·`playwright`)를 올릴 때는 `.github/workflows/ci.yml`의 시각 회귀 컨테이너 이미지(`mcr.microsoft.com/playwright:v<버전>-noble`)도 같은 버전으로 올립니다. 맞지 않으면 컨테이너에 그 버전의 브라우저가 없어 시각 회귀가 실패합니다.
- 의존성을 올릴 때 잠금 파일을 처음부터 다시 풀지 않습니다. `@playwright/test`(범위 지정)와 `playwright`(고정)가 서로 다른 버전으로 풀리면 E2E가 "Playwright Test did not expect test() to be called here"로 모두 실패합니다(1.23.1에서 겪음). Dependabot PR의 잠금 파일을 바탕으로 `pnpm install`하고, 잠금 파일에 Playwright 버전이 하나인지 확인합니다.
- GitHub Actions: 매월, 메이저 제외.
