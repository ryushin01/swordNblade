# Sword & Blade - 검의 회랑

[![CI](https://github.com/ryushin01/swordNblade/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ryushin01/swordNblade/actions/workflows/ci.yml)
![version](https://img.shields.io/badge/version-1.26.0-112b46)
![Storybook](https://img.shields.io/badge/Storybook-10-FF4785?logo=storybook&logoColor=white)

동양 도검부터 신화 속 검까지, 석고 벽에 새긴 부조처럼 진열한 도검 쇼핑몰과 관리자 화면입니다. 배송 국가에 따라 관세·부가세를 미리 계산합니다.

**[쇼핑몰 보기](https://swordnblade-ryushin01.pages.dev/)** · **[English](https://swordnblade-ryushin01.pages.dev/en)** · **[어드민 보기](https://swordnblade-ryushin01.pages.dev/admin)** · **[Storybook](https://swordnblade-ryushin01.pages.dev/storybook/)** · 로그인 없이 바로 쓸 수 있습니다. 어드민에서 바꾼 가격·재고·관세율은 같은 브라우저의 쇼핑몰에 바로 반영됩니다.

> **프로젝트 상태:** 실제로 판매하지 않는 **포트폴리오 프로젝트**입니다. 백엔드 없이 Mock API(MSW)로 동작하며, 상품·공방·가격·주문은 모두 가상 데이터입니다. 세율과 환율은 예시 값입니다.

## 목차

- [핵심 화면](#핵심-화면)
- [주요 기능](#주요-기능)
- [기술 스택](#기술-스택)
- [시작하기](#시작하기)
- [프로젝트 구조](#프로젝트-구조)
- [문서](#문서)
- [웹 폰트](#웹-폰트)
- [출처](#출처)

## 핵심 화면

도검 일러스트는 이미지 파일 없이 코드(SVG)로 그렸고, 사진이 있는 도검(1.23.0~, 지금은 쌍수도 한 점)은 부조 대신 사진으로 보여 줍니다([상품 사진](docs/DEVELOPMENT.md#상품-사진-1230)).

| 첫 화면 인트로 | 쌍수도 상세(상품 사진) |
|---|---|
| ![검은 첫 화면 인트로: 바닥의 고리 위에 떠서 도는 3D 검, 아래에 Sword & Blade 로고와 쇼핑몰 입장하기 버튼, 확대·축소·회전 버튼](docs/images/shop-home.jpg) | ![구리 덧쇠와 붉은 끈을 촘촘히 감은 손잡이의 쌍수도 상품 사진, 아래 사진 다섯 장의 썸네일, 오른쪽 제원·허가 안내 패널](docs/images/shop-detail.jpg) |

| 장바구니 관세 계산 | 주문서 오류 안내 |
|---|---|
| ![국내 출고(쌍수도, 작은 상품 사진)와 독일 출고(롱소드, 작은 부조)를 나누어 관세·부가세를 계산한 장바구니](docs/images/shop-cart.jpg) | ![빈 칸으로 제출했을 때 위에 뜨는 오류 요약과 칸마다 붙은 안내](docs/images/shop-checkout-errors.jpg) |

| 도검 비교 | 찜 목록 |
|---|---|
| ![쌍수도, 클레이모어, 와키자시를 같은 축척으로 나란히 놓고, 그 아래 코등이를 맞춰 윤곽을 겹친 비교 화면](docs/images/shop-compare.jpg) | ![찜한 도검 네 점(쌍수도는 세워 찍은 상품 사진, 나머지는 부조)과 칸마다 놓인 찜 해제 버튼, 오른쪽 위의 정렬 고르기](docs/images/shop-wishlist.jpg) |

| 대장간 | 검 이야기 |
|---|---|
| ![남색 마름모 끈 손잡이의 휜 검 부조와 그 아래 이름·길이·무게·균형점, 오른쪽에 밑그림과 칼날·손잡이 부품을 고르는 버튼과 막대](docs/images/shop-forge.jpg) | ![안으로 휜 팔크스의 부조와, 오른쪽에 101~106년 다키아라는 때와 곳, "투구를 고치게 한 낫칼"이라는 제목과 이야기 글](docs/images/shop-tale.jpg) |

| 전설 금속 | 칠지도 상세 |
|---|---|
| ![전설 금속 분류: 은청색 미스릴, 붉은 금빛 오리하르콘 등 금속마다 빛깔이 다른 장검·단검·레이피어·대검·도 부조 목록](docs/images/shop-metals.jpg) | ![칼몸 양옆으로 가지 셋씩 엇갈려 뻗은 칠지도 부조와 오른쪽 제원·이야기](docs/images/shop-chiljido.jpg) |

| 회원가입 | 어드민 회원 목록 |
|---|---|
| ![이름, 이메일, 비밀번호 칸이 있는 회원가입 화면](docs/images/shop-signup.jpg) | ![가입한 가상 회원의 이름, 이메일, 가입 일시, 주문 수 표](docs/images/admin-users.jpg) |

| 어드민 대시보드 | 어드민 상품 수정 |
|---|---|
| ![판매 상품, 재고 부족, 주문, 허가 확인 대기, 매출 통계와 월별 매출 막대 차트](docs/images/admin-dashboard.jpg) | ![상품 정보·제원·일러스트 입력 폼과 오른쪽 부조 미리보기](docs/images/admin-product-edit.jpg) |

| 어드민 상품 목록 | 어드민 상품 수정의 사진 칸 |
|---|---|
| ![이름·분류·형태·출고지·허가·판매가·재고가 있는 상품 표. 쌍수도의 작은 그림은 상품 사진이고 나머지는 부조](docs/images/admin-products.jpg) | ![사진 칸에 "폴더 사진 5장이 먼저 보입니다"라는 안내와 작은 사진 다섯 장, 아래 사진 올리기 버튼, 오른쪽 부조 미리보기](docs/images/admin-product-photos.jpg) |

언어·모바일 화면은 [디자인 문서](docs/design.md#화면)에 있습니다.

## 주요 기능

**쇼핑몰** (`apps/shop`)

| 기능 | 내용 |
|---|---|
| 검의 회랑 | 동양·서양·중동·아프리카·신대륙의 역사 도검 125점(백제 칠지도 포함), 신화·전설의 검 114점, 미스릴·오리하르콘·아다만트·다마스쿠스강·운철·히히이로카네·우루로 만든 전설 금속 도검 35점, 판타지 창작 도검 12점, 게임·작품 속 검 88점, 모두 374점. 같은 축척으로 그려 길이 차이가 보입니다. 지역·분류와 형태로 거르고, 이름(한글·원어·영문)으로 찾고, 가격·길이로 정렬하며 24점씩 나눠 봅니다. |
| 석고 부조 일러스트 | 칼날·코등이·손잡이 감기·끝장식·술을 매개변수로 그리고 SVG 조명 필터로 부조처럼 보이게 합니다. 전설 금속은 금속마다 빛깔과 표면 무늬(미스릴의 은청색 광택, 오리하르콘의 붉은 금빛, 다마스쿠스의 물결무늬, 운철의 격자 등)를 따로 그립니다. |
| 상세 갤러리 | 부조 그림 다섯 시점(전체·손잡이·칼끝·코등이·칼날 중간 또는 덧쇠)을 썸네일과 이전·다음 버튼으로 넘겨 봅니다. 사진이 있는 도검은 부조 대신 사진을 보여 줍니다(아래 '상품 사진'). 넓은 화면에서는 설명을 스크롤하는 동안 부조가 천천히 돌며 다가오고 빛이 부조를 훑습니다(CSS 스크롤 타임라인). |
| 상품 사진 | 사진이 있으면 사진, 없으면 부조입니다. `sword-photos/<slug>/`에 `1.png`, `2.png`…를 넣고 `pnpm photos`를 실행하면 코드 수정 없이 상세 갤러리·목록 카드·장바구니 그림이 사진으로 바뀝니다(374점 모두 가능, 폴더 이름은 `sword-photos/폴더이름.csv`, `cover.png`는 목록 카드의 대표 사진). 어드민에서 올린 사진도 같은 규칙입니다. 지금은 쌍수도 한 점이고, 도검 비교는 길이를 견주므로 부조를 씁니다. |
| RSS 피드 | 새로 들어온 도검(시드 버전별로 묶음)과 버전별 변경 기록을 RSS 2.0으로 냅니다. 한국어 `/feed.xml`, 영어 `/en/feed.xml`이고 모든 쇼핑몰 화면 머리에 자동 발견 링크가 있습니다. 빌드할 때 한 번 만들어 정적으로 내보내므로 인터넷이 없어도 빌드·실행됩니다. |
| 화면 전환 | 카드를 누르면 카드의 부조(사진이 있는 도검은 사진)가 상세 화면의 큰 그림으로 옮겨 가며 커지고, 나머지 이동은 옅어지며 바뀝니다(React `<ViewTransition>`, 브라우저 View Transitions API). 동작 줄이기를 켜거나 지원하지 않는 브라우저에서는 움직임 없이 바로 바뀝니다. |
| 할인 | 상품마다 할인율과 기간(한국 시간 날짜)을 정합니다. 정가에 줄을 긋고 할인가·할인율을 함께 보여 주고, 할인 중인 도검만 거를 수 있습니다. 가격 정렬·장바구니·관세도 할인가로 계산합니다. |
| 관세 계산 | 출고지별로 묶어 계산합니다. 해외 → 한국(면세 150달러, 미국발 200달러, 관세 8%, 부가세 10%)과 한국 → 해외(국가별 CIF·FOB, 부가세)를 모두 지원합니다. |
| 한국어·영어 | 한국어는 `/`, 영어는 `/en`. 화면 글, 도검 374점의 설명과 이야기, 국가별 허가 안내를 영어로 옮겼고, 머리글에서 언어를 바꿉니다. 어드민은 한국어만 제공합니다. |
| 허가 안내 | 칼날 15cm 이상 진검은 소지허가 대상으로 표시하고, 주문할 때 허가 안내를 확인받습니다. |
| 주문 | 오류 요약과 칸별 안내, 중복 제출 방지, 품절·재고 부족 안내. 금액은 Mock 서버가 다시 계산합니다. 주문 확인은 주문한 기기·회원만 열고, 다른 기기에서는 비회원 주문 조회(주문번호와 이메일)로 찾습니다. 주문 확인은 영수증만 인쇄됩니다. |
| 회원 | 회원가입·로그인, 내 계정(회원 정보·내 주문, 출고 전 주문 취소). 로그인하면 주문서에 이름과 이메일이 채워집니다. |
| 후기 | 구매한 회원만 별점과 글을 남기고, 프로필 사진이 원형으로 보입니다. |
| 도검 연표 | 역사 도검을 시대와 지역 표로 펼쳐 봅니다. |
| 검 이야기 | 형가의 비수, 칸나이의 팔카타, 막탄의 캄필란처럼 검 한 자루에 얽힌 싸움과 전설 13편을 시대순으로 읽습니다(`/tales`). 기록·기록과 전설·전설을 나눠 표시하고 전하는 글을 적으며, 도검 상세와 서로 이어집니다. |
| 대장간 | `/forge`에서 칼날 모양·치수·재질·장식과 코등이·손잡이·끝장식을 골라 나만의 검을 만듭니다. 고르는 대로 부조가 다시 그려지고, 무게·균형점을 어림해 보여 주며, 생김새가 가장 가까운 역사 도검으로 이어집니다. 설계와 이름은 주소에 담겨 공유됩니다. |
| 찜·비교 | 도검을 찜해 모아 보고(로그인하면 계정에 저장, 찜한 순·가격·길이로 정렬), 최대 3점을 같은 축척과 제원 표로 비교하고, 코등이에 맞춰 윤곽을 겹쳐 봅니다. 대장간에서 벼린 검도 함께 견주고, 고른 조합을 주소로 공유합니다. 상세 아래에 같은 지역의 도검을 추천하고, 최근 본 도검(정렬·기록 지우기 가능)을 보여 줍니다. 상세에서 공유 시트나 주소 복사로 도검을 공유합니다. |

**어드민** (`apps/admin`, Ant Design, 쇼핑몰 주소의 `/admin`)

어드민은 쇼핑몰과 같은 주소에서 열려(Next.js multi-zones) Mock 데이터를 함께 씁니다. 로그인 화면에 공개한 데모 계정으로 들어갑니다. 어드민에서 바꾼 내용이 쇼핑몰에, 쇼핑몰 주문이 어드민에 보입니다.

| 메뉴 | 내용 |
|---|---|
| 대시보드 | 상품·재고 부족·주문·허가 확인 대기·매출 통계, 기간별 매출 막대 차트(일별 14일·월별 6개월, 같은 값을 표로도 제공) |
| 상품 | 목록(이름 찾기·정렬·필터), 등록·수정·삭제, 할인율·기간 정하기(판매가 미리보기), 사진 여러 장 올리기(대체 텍스트 필수, 올린 사진이 있으면 쇼핑몰에서 부조 대신 보임). 목록의 작은 그림과 수정 화면의 사진 칸에 폴더 사진도 함께 보여 줌. 칼끝·홈·하몬·상감·손잡이 감기·술 색, 전해지는 이야기, 영어 글까지 고치고 일러스트를 바로 미리 봄 |
| 주문 | 주문 상세 펼치기, 상태 변경(취소하면 재고 복구), 상태 변경 이력(누가 언제 어떤 상태로 바꿨는지), 전체 주문 CSV 내려받기(금액 내역 포함, 수식 주입 방지) |
| 회원 | 쇼핑몰에서 가입한 회원과 회원별 주문 수 |
| 관세·환율 설정 | 환율, 배송비, 국가별 관세율·부가세율·면세 한도 |

## 기술 스택

![React, Next.js, TypeScript, Tailwind CSS, pnpm, Vitest, Cloudflare, GitHub Actions](https://skillicons.dev/icons?i=react,nextjs,ts,tailwind,pnpm,vitest,cloudflare,githubactions)

| 구분 | 사용 기술 |
|---|---|
| 구성 | pnpm 워크스페이스, Turborepo, Feature-Sliced Design v2.1 (Steiger로 검사) |
| 프레임워크 | Next.js 16 (App Router, multi-zones), React 19, TypeScript 6 |
| 쇼핑몰 UI | Tailwind CSS 4, shadcn/ui(Button, Sonner), lucide-react, React `<ViewTransition>`(화면 전환), 자체 WebGL 3D 인트로, Spectral SC(영문·숫자), 한글은 운영체제 산세리프 |
| 어드민 UI | Ant Design 6, @ant-design/icons, @ant-design/charts(매출 차트, 대시보드에서만 따로 내려받음), Lexend Deca(영문·숫자), 펴진고딕(한글) |
| 상태·데이터 | TanStack Query 5, Zustand 5, Zodios 10 (axios·zod 4, API 계약), MSW 3 (Mock API), next-intl 4 (한국어·영어) |
| 품질 | ESLint(Next.js 규칙, import 정렬), Prettier, husky + lint-staged, Vitest 5 + Testing Library, Storybook 10 스토리 테스트(실제 브라우저 + axe), Playwright + axe(프로덕션 빌드·배포 사이트 E2E), eslint-plugin-jsx-a11y, size-limit, Lighthouse CI |
| 모니터링 | Sentry(DSN이 있을 때만), web-vitals |
| 배포 | Cloudflare Pages(Next.js 정적 내보내기, `main` 병합 때 `pnpm deploy:cf`), GitHub Actions(검사·배포), Dependabot |

## 시작하기

Node.js 22 이상(`.nvmrc`)과 pnpm 12가 필요합니다.

```bash
corepack enable pnpm
pnpm install
pnpm dev    # 쇼핑몰 http://localhost:3000 · 어드민 http://localhost:3000/admin
```

`.env`나 비밀값 없이 바로 실행됩니다(`NEXT_PUBLIC_SENTRY_DSN`은 오류 수집용 선택 값).

- **프로덕션으로 보기:** `pnpm build` → `pnpm --filter @snb/shop start`·`pnpm --filter @snb/admin start`(쇼핑몰 http://localhost:3000, 어드민은 같은 주소의 `/admin`). 로컬(서버 모드) 빌드의 쇼핑몰은 `/admin`을 옆에서 띄운 어드민(3001)으로 넘깁니다.
- **인터넷 없이 동작:** 도검 자료는 브라우저 Mock API(MSW)와 시드 JSON, 일러스트는 코드(SVG), 상품 사진과 글꼴은 저장소 파일이라 설치를 마친 뒤에는 인터넷이 없어도 됩니다. 바깥 주소는 링크와 공유 미리보기 주소뿐이고, 오프라인 E2E(`apps/*/e2e/offline.spec.ts`)가 바깥 요청을 모두 끊고 모든 화면을 확인합니다.
- **서비스 워커를 쓸 수 없는 브라우저**(쿠키 차단 등)에서는 Mock API가 페이지 안에서 답하고, Mock API를 켜지 못해도 서버가 그린 목록·상세는 그대로 보입니다.

| 명령 | 설명 |
|---|---|
| `pnpm check` | CI와 같은 검사를 한 번에(린트·서식·타입·커버리지 → 스토리 → 빌드·크기 → E2E → 시각 회귀(Linux) → Lighthouse). `pnpm check quality`처럼 단계만 골라도 됨 |
| `pnpm build` | 두 앱 프로덕션 빌드 |
| `pnpm test` / `test:coverage` | 단위·컴포넌트 테스트 (도메인, Mock API, 일러스트, 두 앱) / 커버리지와 패키지별 하한까지 |
| `pnpm test:storybook` | 모든 스토리를 실제 브라우저에서 렌더링하고 접근성 검사 |
| `pnpm typecheck` / `pnpm lint` | 타입 검사 / ESLint와 FSD 규칙 검사(Steiger) |
| `pnpm format` | Prettier로 서식 정리 (커밋할 때 바뀐 파일은 자동 정리) |
| `pnpm --filter @snb/shop analyze` / `@snb/admin analyze` | 앱별 번들 분석 화면(Turbopack `next analyze`, 빌드 결과물은 만들지 않음) |
| `pnpm --filter @snb/shop size` / `lhci` | 쇼핑몰 번들 크기 / Lighthouse 기준 검사 (먼저 `build` 필요) |
| `pnpm --filter @snb/shop e2e` | 쇼핑몰 프로덕션 빌드 E2E (먼저 `build` 필요, `E2E_BASE_URL`을 주면 배포된 사이트 검사) |
| `pnpm --filter @snb/shop visual` / `pnpm visual:docker [--update]` | 시각 회귀: 주요 화면(데스크톱·모바일, 한·영)과 모든 스토리를 기준 이미지와 비교 (Linux만, macOS는 Docker로) |
| `pnpm --filter @snb/shop screenshots` | README 화면과 사이트 공유 그림(`public/og.jpg`) 다시 찍기 (먼저 `ADMIN_ORIGIN=http://localhost:3102 pnpm build`, 브라우저 안 Mock 데이터) |
| `pnpm photos` | `sword-photos/<slug>/` 폴더의 상품 사진을 WebP와 목록 파일로 만들기 (사진을 넣거나 뺀 뒤. `pnpm dev`도 시작할 때 실행, [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) '상품 사진') |
| `pnpm --filter @snb/shop storybook` | 쇼핑몰 Storybook (`http://localhost:6006`) |
| `pnpm --filter @snb/shop fonts` | 한글 웹 폰트(화면·상세 글자 파일과 나머지 조각) 다시 만들기 (화면 글자를 바꾼 뒤. 파이썬의 fontTools·brotli가 필요하며, 설치가 막힌 환경은 가상 환경을 만들어 `FONTS_PYTHON`으로 알려 줌: `docs/DEVELOPMENT.md` '한글 글꼴 다시 만들기') |

## 프로젝트 구조

```
apps/
├─ shop/       쇼핑몰 (Next.js, FSD: _app · _pages · widgets · features · entities · shared)
└─ admin/      어드민 (Next.js + Ant Design, FSD)
packages/
├─ api/        Mock API 계약(zod + Zodios), axios 클라이언트
├─ domain/     타입, 관세 계산, 표시 형식
├─ mocks/      시드 데이터, Mock DB, MSW 핸들러
├─ react-kit/  두 앱이 함께 쓰는 React 훅
└─ sword-art/  도검 부조·겹쳐 보기 SVG 렌더러, 칼날 로고, 상품 사진 목록
sword-photos/  상품 사진 원본(<slug>/1.png …)과 폴더 이름 표(폴더이름.csv)
docs/          문서와 스크린샷
```

## 문서

| 문서 | 내용 |
|---|---|
| [개발 가이드](docs/DEVELOPMENT.md) | 구조, FSD 규칙, Mock API, 서버 렌더링, 성능, 테스트, 접근성 점검 |
| [아키텍처](docs/ARCHITECTURE.md) | 구성, FSD 구조, 데이터 흐름, multi-zones |
| [시퀀스 다이어그램](docs/sequence-diagrams.md) | Mock API 시작(서비스 워커·페이지 안 모드), 쇼핑몰·어드민 데이터 공유, 관세 미리 계산과 주문(금액 변경·품절), 주문 확인과 비회원 조회, 회원 로그인과 내 주문, 어드민의 주문 상태 변경 이력과 기간별 매출, 상품 사진이 폴더에서 화면까지 가는 흐름 |
| [디자인](docs/design.md) | 참고 사이트, 글꼴, 팔레트와 대비, 부조 일러스트 원리, 언어·모바일 화면 |
| [배포 가이드](docs/DEPLOYMENT.md) | 배포처·병합 관문·운영 장애 때 되돌리는 방법 |
| [CI · 배포](docs/ci-deploy.md) | GitHub Actions, Cloudflare Pages 정적 배포(되돌리는 방법 포함), 배포 후 검사, Dependabot |
| [운영 매뉴얼](docs/RUNBOOK.md) | 배포 확인, 롤백, 자주 겪는 문제 |
| [관세 계산](docs/customs.md) | 계산 규칙, 국가별 예시 값, 허가 안내 |
| [3D 모델 교체](docs/3d-models.md) | 첫 화면 인트로의 검 모델을 폴더에 넣어 바꾸는 방법 |
| [기술 결정 기록](docs/adr/001-monorepo-mock-api.md) | 모노레포와 브라우저 Mock API |
| [결정 기록](docs/DECISIONS.md) · [WBS](docs/wbs/README.md) | 질문·답·결정 전문, 파트별 작업 분해 |
| [로드맵](ROADMAP.md) · [보안 정책](SECURITY.md) | 진행 현황, 취약점 제보와 보안 기준 |
| [버전 기록](CHANGELOG.md) | 버전별 변경 내용 |

## 웹 폰트

쇼핑몰은 한글을 운영체제 산세리프(1.13.0 디자인 개편~, Apple SD 산돌고딕 Neo, 맑은 고딕, Noto Sans CJK)로, 영문·숫자를 Spectral SC(1.17.7~)로 그립니다. 어드민은 영문·숫자 Lexend Deca, 한글 펴진고딕입니다. 표에서 "보관"인 글꼴은 화면에서 쓰지 않고 Storybook 미리보기와 다시 쓸 일을 위해 남겨 둔 파일입니다(KoPub바탕 선언은 1.16.2에서 화면 CSS에서 뺌).

| 글꼴 | 쓰는 곳 | 굵기 |
|---|---|---|
| Spectral | 보관(Storybook 미리보기, 예전 영문·숫자) | 400·500·600 |
| Pirata One | 보관(화면에서는 쓰지 않음, 예전 영어 화면의 큰 제목) | 400 |
| KoPub바탕 (SIL OFL판, 줄인 파일 이름 SnbBatang) | 보관(Storybook 미리보기, 예전 한글 제목·본문) | 400 |
| 나눔손글씨 붓 | 보관(화면에서는 쓰지 않음, 예전 칼 이름의 한글) | 400 |
| Spectral SC | 쇼핑몰 영문·숫자 | 400·500·700 |
| Lexend Deca | 어드민 영문·숫자 | 가변 100~900 |
| 펴진고딕 | 어드민 한글(KS X 1001 서브셋) | 400·700 |

- 모든 글꼴은 저장소에 넣은 파일을 같은 사이트에서 제공하며, 빌드할 때도 내려받지 않습니다. 저작자·라이선스·원본은 아래 출처 표에 있습니다.
- Spectral·Pirata One·Spectral SC(`apps/shop/src/_app/fonts`, 라이선스 `OFL-*.txt`)와 Lexend Deca(`apps/admin/src/_app/fonts`)는 Google Fonts의 라틴 글자 묶음을 그대로 담은 Fontsource 판 파일입니다.
- KoPub바탕은 Google Fonts가 SIL OFL 1.1로 배포하는 판을 화면 글자 파일·상세 글자 파일·나머지 조각으로 줄인 것입니다(`pnpm --filter @snb/shop fonts`). OFL의 예약 이름 때문에 줄인 파일은 SnbBatang이라는 이름으로 씁니다.

## 출처

| 자료 | 저작자 | 사용 허락 | 원본 |
|---|---|---|---|
| Spectral 글꼴 (라틴 400·500·600, Fontsource 5.3.0) | Production Type | SIL OFL 1.1 | [Google Fonts](https://fonts.google.com/specimen/Spectral), [Fontsource](https://fontsource.org/fonts/spectral) |
| Pirata One 글꼴 (라틴 400, Fontsource 5.3.0) | Rodrigo Fuenzalida, Nicolas Massi | SIL OFL 1.1 (예약 이름 Pirata) | [Google Fonts](https://fonts.google.com/specimen/Pirata+One), [Fontsource](https://fontsource.org/fonts/pirata-one) |
| KoPub바탕 글꼴 (화면·상세 글자 파일과 조각으로 줄여 SnbBatang으로 이름을 바꿈) | 문화체육관광부, 한국출판인회의 | SIL OFL 1.1 (예약 이름 KoPub Batang) | [google/fonts](https://github.com/google/fonts/tree/main/ofl/kopubbatang) |
| Nanum Brush Script(나눔손글씨 붓) 글꼴 (쓰는 글자만 남긴 `sword-brush.woff2`) | NHN(네이버), 디자인 산돌커뮤니케이션 | SIL OFL 1.1 | [Google Fonts](https://fonts.google.com/specimen/Nanum+Brush+Script) |
| Spectral SC 글꼴 (라틴 400·500·700, Fontsource 5.3.1, 쇼핑몰) | Production Type | SIL OFL 1.1 | [Google Fonts](https://fonts.google.com/specimen/Spectral+SC), [Fontsource](https://fontsource.org/fonts/spectral-sc) |
| Lexend Deca 글꼴 (라틴 가변, Fontsource 5.3.1, 어드민) | The Lexend Project Authors | SIL OFL 1.1 | [Google Fonts](https://fonts.google.com/specimen/Lexend+Deca), [Fontsource](https://fontsource.org/fonts/lexend-deca) |
| 펴진고딕(Pyeojin Gothic) 글꼴 (KS X 1001 한글 음절만 남긴 서브셋, 400·700, 어드민 한글) | 서지환(엔파피) | SIL OFL 1.1 | [눈누](https://noonnu.cc/font_page/1586) (`apps/admin/src/_app/fonts/OFL-PyeojinGothic.txt`) |
| Excalibur - Fate/Grand Order 3D 모델 (첫 화면 인트로의 검, `apps/shop/public/models/excalibur-fgo/`, 파일 이름을 바꾸고 그림을 1024px JPEG로 줄이고 법선 맵을 뺌. 다른 glTF 모델은 `public/models/custom/`에 넣으면 바뀜, [docs/3d-models.md](docs/3d-models.md)) | [Beto Alarcon](https://sketchfab.com/betabel) | CC-BY-4.0 (출처 표기 필수, 상업 사용 가능) | [Sketchfab](https://sketchfab.com/3d-models/excalibur-fategrand-order-21b24182fdbd46dc9d44ff3d1d00d660) |
| 쌍수도 상품 사진 5장 (원본 `sword-photos/ssangsudo/`, WebP로 바꾼 것 `apps/*/public/photos/swords/ssangsudo/`. 상세 갤러리·목록 카드·장바구니·공유 이미지·어드민에 씀) | ryushin01 (생성 도구로 만든 이미지, 배경 제거) | AI 생성 이미지(실물 사진이 아님) | 저장소 파일 |

> This work is based on "Excalibur - Fate/Grand Order" (https://sketchfab.com/3d-models/excalibur-fategrand-order-21b24182fdbd46dc9d44ff3d1d00d660) by Beto Alarcon (https://sketchfab.com/betabel) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)
