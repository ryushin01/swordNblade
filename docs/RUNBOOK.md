# 운영 매뉴얼

운영은 Cloudflare Pages 프로젝트 둘(`swordnblade-ryushin01` 쇼핑몰+어드민, `swordnblade-admin-ryushin01` 어드민 단독)이고, `main` 병합 때 Deploy 워크플로가 `pnpm deploy:cf`로 올린 정적 파일입니다(2026-12-06 Vercel 팀 일시 중지로 이전). 서버·DB가 없어 장애의 대부분은 배포·빌드 문제입니다. 배포 구성은 `docs/ci-deploy.md`에 있습니다.

## 확인할 곳

| 대상 | 위치 |
| :--- | :--- |
| 쇼핑몰 | https://swordnblade-ryushin01.pages.dev/ (영어 `/en`) |
| 어드민 | https://swordnblade-ryushin01.pages.dev/admin (단독 주소 `https://swordnblade-admin-ryushin01.pages.dev`) |
| Storybook | `/storybook/`, `/admin/storybook/` |
| 버전 확인 | 두 앱의 `/version.txt`(빌드한 커밋) |
| 배포 실행 기록 | `gh run list -w deploy.yml`(`main` 병합마다 한 번), Cloudflare 대시보드의 Deployments |
| 배포 후 검사 | `.github/workflows/live-check.yml`(배포 뒤 Actions에서 Run workflow) |

## 장애 등급

| 등급 | 정의 | 예시 |
| :--- | :--- | :--- |
| SEV-1 | 쇼핑몰이 열리지 않거나 모든 화면 오류 | 배포 실패, 빌드 산출물 오류 |
| SEV-2 | 일부 기능 오류, 우회 가능 | `/admin`이 열리지 않음, 주문·로그인 실패, 도검 이미지 누락 |
| SEV-3 | 표시 문제 | 특정 폭에서 어긋남 |

## 배포 직후 확인

```bash
curl -s -o /dev/null -w "%{http_code}\n" https://swordnblade-ryushin01.pages.dev/
curl -s -o /dev/null -w "%{http_code}\n" https://swordnblade-ryushin01.pages.dev/admin
curl -s https://swordnblade-ryushin01.pages.dev/version.txt
curl -s https://swordnblade-admin-ryushin01.pages.dev/admin/version.txt
```

`/version.txt`가 병합 커밋과 같고 두 앱의 `/storybook/`, `/admin/storybook/`이 200이어야 합니다. `/version.txt`는 Deploy 워크플로도 올린 뒤 확인하고(1.23.3~, 2분 안에 그 커밋이 아니면 실패), `live-check.yml`(수동 실행)이 같은 확인과 E2E를 돌립니다.

## 롤백

1. Cloudflare 대시보드의 Workers & Pages에서 문제가 난 프로젝트(쇼핑몰, 어드민 또는 둘 다)의 Deployments에서 직전 정상 배포를 **Rollback to this deployment**로 되돌립니다(또는 직전 태그를 체크아웃해 `pnpm deploy:cf`).
2. 소스는 문제의 PR을 되돌리는 PR(squash 병합이므로 `git revert <병합 커밋>` 브랜치)로 고칩니다. `main`에 직접 푸시하지 않습니다.

## 자주 겪는 문제

| 증상 | 원인과 조치 |
| :--- | :--- |
| `/admin`이 열리지 않음 | 정적 배포는 어드민 파일을 쇼핑몰 프로젝트의 `/admin` 아래에 함께 올립니다. `dist/shop/admin.html`이 있는지, `pnpm build:static`을 마치고 올렸는지 확인합니다. 서버(Next) 모드로 빌드했다면 쇼핑몰이 `ADMIN_ORIGIN`으로 넘기므로 `ADMIN_ORIGIN`을 꼭 줘야 합니다. |
| 주문·상품 번호 주소(`/orders/<번호>`, `/admin/products/<번호>`)가 열리지 않음 | `_redirects`의 재작성(200)이 자리표시 화면(`…/_`)으로 보냅니다. 배포 폴더의 `_redirects`가 올라갔는지 확인합니다. |
| 쇼핑몰과 어드민의 데이터가 다름 | 어드민 단독 주소는 출처가 달라 데이터를 공유하지 않습니다. `/admin`으로 엽니다. |
| 데이터가 이상함·초기화하고 싶음 | 가상 데이터는 브라우저 localStorage(`snb-db-v1`)에 있습니다. 시드 버전이 올라가면 새 도검이 뒤에 붙고 기존 도검의 판매 정보는 그대로입니다. 브라우저 저장소를 지우면 시드로 돌아갑니다. |
| 서비스 워커가 켜지지 않음 | 쿠키 차단 등으로 등록이 거부되면 같은 핸들러를 페이지 안에서 돌립니다(`InPageFetch`). 화면은 그대로 뜹니다. |
| 번들 크기 검사 실패 | 화면 코드가 `@snb/mocks` 묶음을 값으로 불러왔는지 확인합니다(`import type` 또는 `@snb/mocks/admin-account` 같은 하위 경로). 예산(JS 540 kB, CSS 12 kB)은 올리지 않습니다. |
| 시각 회귀 실패 | 기준 이미지는 Linux 기준입니다. 로컬은 `pnpm visual:docker`, 일부러 바꾼 화면이면 `pnpm visual:docker --update`로 기준 이미지를 다시 만들어 커밋합니다. |
| 도검 공유 이미지 파일 누락으로 단위 테스트 실패 | `apps/shop`에서 `node scripts/generate-og.mjs http://localhost:3101 --missing`으로 만듭니다. |
| 폴더에 넣은 상품 사진이 화면에 안 나옴 | `pnpm photos`를 실행했는지 확인합니다(`pnpm dev`는 시작할 때 한 번만 실행). 폴더 이름이 `sword-photos/폴더이름.csv`의 slug와 같아야 하고, 원본(`sword-photos/`)·결과 파일(`apps/*/public/photos/swords/`)·목록(`packages/sword-art/src/photos.generated.ts`)을 함께 커밋해야 배포본에 나옵니다. |
| 상품 사진 검사(`photo-folder.test.ts`)가 실패 | 폴더와 목록이 다르면 `pnpm photos`, 안내 표가 낡았으면(도검을 더함) `pnpm --filter @snb/shop exec vitest run src/entities/sword/model/photo-folder.test.ts -u`로 다시 만듭니다. |
| 의존성을 올린 뒤 E2E가 전부 "did not expect test() to be called here"로 실패 | 잠금 파일에 Playwright가 두 버전으로 풀린 것입니다. `docs/ci-deploy.md`의 Playwright 주의점을 봅니다. |
| 배포가 막힘 | Deploy 워크플로가 실패했으면 `gh run view <실행 번호> --log-failed`로 까닭을 보고, 시크릿(`CLOUDFLARE_API_TOKEN`·`CLOUDFLARE_ACCOUNT_ID`)이 없으면 "시크릿 확인" 단계가 없는 이름을 알리고 실패합니다(1.23.4~). 손 실행이 `skipped`면 `main`이 아닌 브랜치를 고른 것입니다(1.23.3~). Cloudflare Pages 무료 한도(월 빌드 500회)는 `wrangler pages deploy`로 올리는 직접 업로드(워크플로·이 Mac 모두)에는 해당하지 않습니다. 이 Mac에서 올릴 때 로그인이 풀렸으면 `wrangler login`을 다시 합니다. Vercel 팀이 풀리면(2027-01-05 이후) `docs/ci-deploy.md`의 '되돌리는 방법'을 봅니다. |
| 인트로 3D 모델(`.gltf`)을 넣은 PR이 서식 검사에서 실패 | 1.23.2부터 `apps/shop/public/models/**/*.gltf`는 Prettier 검사에서 빠집니다(`.prettierignore`). 그 전 버전 브랜치라면 최신 `main`을 받습니다. `.glb`는 서식 검사 대상이 아닙니다. |
| 커밋이 `lint-staged`에서 멈춤 | 스테이징한 파일의 ESLint·Stylelint·Prettier 오류를 고칩니다. `--no-verify`로 우회하지 않습니다. |

## 사후 분석

SEV-1·2는 복구 뒤 원인과 재발 방지(테스트·검사 추가)를 PR 본문과 `CHANGELOG.md`에 남깁니다.
