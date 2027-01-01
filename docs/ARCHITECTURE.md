# 아키텍처

pnpm 워크스페이스 + Turborepo 모노레포입니다. 구현 메모는 `docs/DEVELOPMENT.md`, 디자인은 `docs/design.md`, 관세는 `docs/customs.md`, CI·배포는 `docs/ci-deploy.md`, 흐름별 그림은 `docs/sequence-diagrams.md`, 운영은 `docs/RUNBOOK.md`, 3D 모델 교체는 `docs/3d-models.md`, 결정의 배경은 `docs/adr/`에 있습니다.

## 구성

| 위치 | 역할 |
| :--- | :--- |
| `apps/shop` | 쇼핑몰(포트 3000). Next.js 16 App Router, Tailwind CSS 4, shadcn/ui, React `<ViewTransition>`(화면 전환), next-intl(한국어 `/`, 영어 `/en`) |
| `apps/admin` | 어드민(포트 3001, `basePath: '/admin'`). Ant Design 6, @ant-design/charts(대시보드의 기간별 매출 차트만 `next/dynamic`으로 따로 내려받음), 한국어만 |
| `packages/api` | Mock API 계약(zod 스키마 + Zodios), axios 클라이언트, `ApiRequestError` |
| `packages/domain` | 타입, 관세 계산 `estimateCustoms`, 표시 형식 |
| `packages/mocks` | 시드 데이터, Mock DB, MSW 핸들러(브라우저·Node 진입점) |
| `packages/react-kit` | 두 앱이 함께 쓰는 React 훅: `useRouteId`(정적 배포의 자리표시 주소), `useMinuteNow`(분 단위 '지금'), `useStorageChange`(다른 탭의 저장소 변경), `useSubmitLock`(중복 제출 방지) |
| `packages/sword-art` | 도검 부조·겹쳐 보기 SVG 렌더러, 칼날 로고, 상품 사진 목록(`photos.generated.ts`, `pnpm photos`가 `sword-photos/`에서 만듦)과 사진을 찾는 함수 |

공유 TS 패키지는 빌드하지 않고 앱이 `transpilePackages`로 읽습니다. 공통 상태는 TanStack Query 5(서버 상태)와 Zustand 5(UI 상태)입니다.

## 화면 구조(FSD v2.1)

두 앱 모두 `_app` → `_pages` → `widgets` → `features` → `entities` → `shared`(Next.js 때문에 `_app`·`_pages` 이름). `src/app/`의 라우트 파일은 `_pages`·`_app`을 다시 내보내기만 합니다. 슬라이스는 아래 층만 공개 API(`index.ts`)로 가져오고, `pnpm lint`의 Steiger가 검사합니다(`fsd/typo-in-layer-name`만 끔).

## 데이터 흐름

```text
화면 ──@snb/api(Zodios, axios)──▶ MSW 서비스 워커(또는 InPageFetch) ──▶ Mock DB(localStorage `snb-db-v1`)
서버 렌더링·테스트 ──▶ 모듈에서 바로 시드·Mock DB 읽기
```

- 시드 JSON은 정적 라우트가 빌드할 때 `SEED_BUNDLE`로 만들어 `/mock-seed.json`(어드민은 `/admin/mock-seed.json`)으로 내려 줍니다. 앱은 첫 API 요청 전에 `startMockApi`로 이를 받아 DB를 만들고 워커를 켭니다.
- 응답은 계약의 zod 스키마로 검사하고, 주문 금액·재고는 Mock 서버가 다시 계산합니다.
- Mock API를 켜지 못해도 서버가 시드로 그린 목록·상세는 남고 다시 시도 버튼을 보여 줍니다.

## 쇼핑몰과 어드민을 한 주소로(multi-zones)

서버(Next) 모드에서는 쇼핑몰의 `rewrites`가 `/admin`을 어드민 앱으로 넘겨 같은 출처에서 열립니다. 넘길 주소는 빌드할 때 `ADMIN_ORIGIN`(기본 `http://localhost:3001`)으로 정합니다. 운영(Cloudflare Pages 정적 배포)은 어드민 정적 파일을 쇼핑몰 사이트의 `/admin` 아래에 함께 올려 같은 출처를 만듭니다(`scripts/build-static.mjs`, `docs/ci-deploy.md`).

## 렌더링과 언어

서버 컴포넌트가 목록·상세를 먼저 그리고 클라이언트가 Mock API로 이어받습니다. 운영의 정적 내보내기(`STATIC_EXPORT=1`)에서는 이 서버 렌더링을 빌드 때 한 번 하고, 요청마다 달라지는 검색 조건·입장 쿠키·주문번호는 브라우저가 읽어 그립니다. 쇼핑몰은 next-intl로 한국어·영어를 나눠 서버에서 그립니다. RSS 피드(`/feed.xml`, `/en/feed.xml`)는 빌드할 때 `CHANGELOG.md`와 시드로 만듭니다.

## 빌드와 검사

`pnpm build`가 두 앱(Storybook 포함)을 빌드합니다. 검사는 `pnpm check`(`scripts/check.mjs`) 하나로 모으고 CI가 단계마다 부릅니다(`docs/ci-deploy.md`).
