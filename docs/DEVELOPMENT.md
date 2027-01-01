# 개발 가이드

## 워크스페이스

| 패키지 | 역할 |
|---|---|
| `@snb/api` | Mock API 계약(`contract.ts`, zod 스키마 + Zodios `makeApi`), 클라이언트 `createApiClient`(axios 인스턴스 `http`와 Zodios `api`), `ApiRequestError`. 스키마가 도메인 타입과 같은지는 `type-checks.ts`가 타입 검사로 확인 |
| `@snb/domain` | 타입(`Sword`, `Order`, `CustomsConfig`), 관세 계산 `estimateCustoms`, 소지허가 판단, 금액·길이 표시 형식 |
| `@snb/mocks` | 374점 시드 데이터(`seed.ts`의 16점과 `catalog/`의 358점)와 시드 묶음(`/seed-bundle`), 메모리 DB(`createDbWithSeed`, 서버·테스트용 `createDb`), MSW 핸들러, 브라우저(`/browser`)·Node(`/node`) 진입점 |
| `@snb/react-kit` | 두 앱이 함께 쓰는 React 훅(`useRouteId`, `useMinuteNow`, `useStorageChange`, `useSubmitLock`). 앱은 `shared/lib`에서 다시 내보내거나 바로 가져옴 |
| `@snb/sword-art` | 도검 부조 `SwordRelief`, 겹쳐 보기 `SwordOverlay`, 칼날 로고 `BladeMark` |
| `@snb/shop` | 쇼핑몰 (포트 3000) |
| `@snb/admin` | 어드민 (포트 3001, `basePath: '/admin'`) |

패키지는 빌드하지 않고 TypeScript 소스를 그대로 내보냅니다. 두 앱은 `next.config.ts`의 `transpilePackages`로 읽습니다.

## 쇼핑몰과 어드민을 한 주소로 (multi-zones)

- 어드민은 `basePath: '/admin'`으로 빌드하고, 쇼핑몰이 `/admin` 요청을 어드민 앱으로 넘깁니다(`apps/shop/next.config.ts`의 rewrites). 그래서 두 앱이 **같은 출처(origin)** 에서 열립니다.
- 넘길 주소는 빌드할 때 `ADMIN_ORIGIN`으로 정합니다. 기본값은 `http://localhost:3001`이라 인터넷 없이도 `/admin`이 열립니다. 서버(Next) 모드에서만 쓰이고, 운영의 정적 배포(Cloudflare Pages)는 어드민 파일을 같은 사이트의 `/admin` 아래에 함께 올립니다(`docs/ci-deploy.md`).
- `pnpm dev`로 두 앱을 함께 띄우고 `http://localhost:3000/admin`으로 엽니다. 어드민만 따로 열려면 `http://localhost:3001/admin`입니다.
- 쇼핑몰과 어드민 사이의 이동은 다른 앱으로 넘어가므로 `next/link`가 아닌 일반 `a` 링크를 씁니다.

## FSD 구조

두 앱 모두 Feature-Sliced Design v2.1을 따릅니다(층 순서와 전체 구성은 [아키텍처](ARCHITECTURE.md)).

- Next.js 규칙에 맞춰 계층 이름을 `_app`, `_pages`로 씁니다. `src/app/`의 라우트 파일은 `_pages`와 `_app`을 다시 내보내기만 합니다.
- 슬라이스는 자기보다 아래 계층만, 공개 API(`index.ts`)로만 가져옵니다.
- 한 페이지에서만 쓰는 코드는 그 페이지 슬라이스에 둡니다. 두 곳 이상에서 쓰게 되면 `features`·`widgets`로 올립니다. (예: 배송 국가 선택은 상세와 장바구니에서 써서 `features/choose-destination`)
- `pnpm lint`가 Steiger로 규칙을 검사합니다. `_app`·`_pages` 이름 경고(`fsd/typo-in-layer-name`)만 끕니다.

## Mock API

- 시작: 첫 API 요청 전에 `startMockApi`가 시드 JSON(쇼핑몰 `/mock-seed.json`, 어드민 `/admin/mock-seed.json`)을 받아 DB를 만들고 MSW 워커를 켭니다(`shared/api/client.ts`).
- 요청: 앱은 `fetch` 대신 `@snb/api`의 Zodios 클라이언트(`api.getSwords()` 등, axios XHR)로 요청하고, MSW 서비스 워커가 XHR도 가로챕니다. 응답은 계약의 zod 스키마로 검사하고(요청 본문 검사는 Mock 서버가 함), 실패 응답은 `ApiRequestError`로 던집니다. 3D 모델처럼 계약 밖의 파일은 같은 axios 인스턴스(`http`)로 받습니다. 앱 코드에는 Fetch API 직접 호출이 없습니다.
- 시드 JSON은 Mock API를 켜기 전에 받아야 하므로 `@snb/mocks`의 `seed-loader.ts`가 Mock 대기 플러그인이 없는 axios 인스턴스로 받습니다(`@snb/api`는 테스트에서 `@snb/mocks`를 써서, 순환을 피하려고 axios만 씀).
- 저장: 두 앱이 같은 워커(`/mockServiceWorker.js`)와 같은 localStorage 키(`snb-db-v1`)를 써서 데이터를 함께 씁니다. 새로고침해도 남고, 저장소를 못 쓰는 환경에서는 메모리로만 동작합니다.
- 서비스 워커를 쓸 수 없을 때(1.16.1): 쿠키 차단 등으로 워커 등록이 거부되거나 제한 시간 안에 켜지지 않으면, `startMockApi`가 같은 핸들러를 페이지 안에서 돌리는 함수(`InPageFetch`, `in-page-fetch.ts`, MSW `getResponse`)를 돌려주고, `@snb/api` 클라이언트가 요청을 axios의 fetch 어댑터(`env.fetch`)로 그 함수에 넘깁니다(네트워크로 보내지 않음, 상태 검사·오류 변환은 같음). 이 모드는 XHR로 보내는 API만 답하므로 어드민에서 올린 사진(`<img src="/api/images/…">`)은 보이지 않습니다. 서비스 워커 API가 아예 없는 브라우저는 MSW가 스스로 페이지 안 가로채기(fallback mode)로 바꿉니다.
- Mock API를 아예 켜지 못하면(시드 JSON을 받지 못함) 서버가 시드로 먼저 그린 목록·상세를 지우지 않고, 위에 '불러오지 못했습니다'와 다시 시도 버튼을 보여 줍니다(1.16.1, 상세 `sword-detail.tsx`).
- 시드 JSON은 정적 라우트(`src/app/mock-seed.json/route.ts`)가 빌드할 때 `SEED_BUNDLE`(시드 버전·도검·주문·도검이 들어온 버전 표)로 만듭니다. 그래서 도검 목록이 화면 자바스크립트에 들어가지 않고, 도검을 더해도 화면 JS가 커지지 않습니다(1.4.0). 서버 렌더링·Node Mock 서버·테스트는 모듈에서 바로 읽습니다.
- 화면 코드(클라이언트 컴포넌트와 그것이 불러오는 모듈)는 `@snb/mocks` 묶음을 값으로 불러오지 않습니다(도검 목록 전체가 따라 들어옴). 타입만 불러오거나(`import type`), `@snb/mocks/admin-account`처럼 하위 경로를 씁니다. 다시 들어오면 번들 크기 검사(540 kB)가 실패합니다.
- Mock DB는 읽고 쓸 때마다 저장소를 다시 읽어, 다른 앱이 바꾼 값을 바로 봅니다. 저장된 값이 없으면 지금 메모리 상태를 유지합니다(시드로 되돌리지 않음).
- 도검을 더할 때마다 시드 버전을 하나 올리고 새 id를 그 버전에 등록합니다(`seed-bundle.ts`의 `ADDED_IN`). 예전 데이터에는 새 도검을 뒤에 붙이고, 이미 있는 도검의 판매 정보(이름·가격·재고·할인)는 그대로 둡니다. 게임·작품 속 검은 원작 이름 그대로 본뜬 비공식 팬 재현품으로, 작품별 파일(`catalog/fiction*.ts`)에 두고 `fiction-kit.ts`의 `fiction()`으로 적습니다. 생김새는 나무위키 문서의 그림을 받아 보고 맞춥니다(글에는 생김새가 거의 없음).

  | 시드 버전 | 앱 버전 | 내용 | id 목록 |
  |---|---|---|---|
  | 11 | 1.1.0 | 34점(단검·대검 보충, 게임 속 검의 실제 원형, 판타지·게임 분류) | `catalog/index.ts`의 `CATALOG_V11_IDS`(`db.ts`가 버전 11에 들어온 도검으로 적음) |
  | 12 | 1.2.0 | 게임·작품 속 검 10점. 원작의 합체검으로 바꾼 창작품 삼합 대검은 뺌(`REMOVED_SEED_IDS`, 예전 데이터에서도 지움) | `CATALOG_V12_IDS` |
  | 13 | 1.3.0 | Fate 시리즈 12점과 다른 작품의 검 15점 | `CATALOG_V13_IDS` |
  | 14 | 1.5.0 | 「가공의 도검」 3단계 1차 16점(`catalog/fiction-works-2.ts`) | `CATALOG_V14_IDS` |
  | 15 | 1.6.0 | 사용자가 고른 2차 30점(`fiction-works-3.ts`) | `CATALOG_V15_IDS` |
  | 16 | 1.7.0 | 새 도검 없이 1.2.0\~1.5.0 게임·작품 속 검 21점의 그림을 원작 그림대로 고침(예전 데이터의 그림도 바뀜) | - |

- 어드민만 따로 열리면 루트에 워커가 없으므로 `/admin/mockServiceWorker.js`를 `/admin` 범위로 등록합니다(`Service-Worker-Allowed` 헤더). 이때는 데이터가 쇼핑몰과 공유되지 않습니다.
- 테스트: `NEXT_PUBLIC_API_MOCKING=off`로 브라우저 워커를 끄고 `createMockServer()`(MSW Node)를 씁니다.
- 주문 금액은 클라이언트가 보낸 값을 쓰지 않고 Mock 서버가 주문 시각의 판매가(할인 적용)와 `estimateCustoms`로 다시 계산합니다. 재고 부족(409), 입력 오류(422)도 서버에서 판단합니다.
- 주문 수량은 도검마다 1~5 정수입니다(`MAX_ORDER_QUANTITY`, 아니면 422). 같은 도검이 여러 줄이면 합쳐서 재고를 확인하고 뺍니다. 재고가 모자라거나 판매가 끝난 도검이 있으면 409에 `code: 'out-of-stock'`과 도검(`swordId`)·남은 재고(`stock`)를 담아, 주문서가 화면 언어로 어느 도검인지 알리고 장바구니로 안내합니다.
- 상품 등록·수정 모두 주소(slug)가 다른 상품과 겹치면 409(`fields.slug`)입니다. 주문번호의 날짜(`SNB-YYYYMMDD-NNNN`)는 한국 시간입니다.

| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/api/swords?category=` | 상품 목록 |
| GET | `/api/swords/:slug` | 상품 상세 (slug 또는 id) |
| POST · PUT · DELETE | `/api/swords`, `/api/swords/:id` | 상품 등록·수정·삭제 |
| GET · PUT | `/api/customs-config` | 관세·환율 설정 |
| GET · POST | `/api/orders` | 주문 목록·주문 |
| GET · PATCH | `/api/orders/:id` | 주문 상세(주문한 기기의 주문 키 `X-Order-Key`·주문한 회원·어드민만)·상태 변경. 상태가 바뀔 때마다 주문의 `history`에 `{ status, at, by }`(by: `customer`·`admin`·`system`)를 덧붙임. 같은 상태를 다시 고르면 덧붙이지 않고, 1.19.0 전에 만든 주문(시드 주문 포함)은 다음 변경부터 기록 |
| POST | `/api/orders/lookup` | 비회원 주문 조회: 주문번호와 주문할 때 쓴 이메일이 맞으면 `{ id, accessKey }`, 틀리면 무엇이 틀렸는지 밝히지 않고 404 |
| GET | `/api/stats` | 대시보드 통계 |
| POST · GET | `/api/images`, `/api/images/:id` | 사진 올리기(이미지만, 5MB 이하, IndexedDB에 저장)·받기 |
| POST | `/api/auth/signup`, `/api/auth/login`, `/api/auth/logout` | 회원가입·로그인·로그아웃. 성공하면 `{ token, user }` |
| GET | `/api/auth/me`, `/api/me/orders` | 로그인한 회원과 그 회원의 주문(`Authorization: Bearer <token>`, 없으면 401) |
| GET · PUT | `/api/me/wishlist` | 회원의 찜 목록(로그인 필요) |
| POST | `/api/me/orders/:id/cancel` | 회원의 출고 전 주문 취소, 재고 복구 |
| GET · POST | `/api/swords/:slug/reviews` | 후기 목록·등록(구매한 회원만, 한 도검에 한 번) |
| PUT | `/api/me/profile` | 프로필 사진 바꾸기·지우기 |
| POST | `/api/admin/login`, `/api/admin/logout` | 어드민 데모 로그인 |
| GET | `/api/users` | 어드민 회원 목록(회원별 주문 수, 비밀번호 해시 제외) |

어드민은 로그인 화면에 공개한 데모 계정으로 들어가며, 브라우저의 Mock API가 어드민 전용 API에 토큰을 요구합니다(단위 테스트는 `requireAdmin` 없이 돌립니다). 토큰과 데이터가 모두 브라우저 안에 있어 실제 보안은 아닙니다(보안 기준은 [SECURITY.md](../SECURITY.md)).

주문번호(`SNB-날짜-순번`)는 짐작하기 쉬워 그것만으로는 주문 확인(받는 분 이름·주소·연락처)을 열지 않습니다. 주문할 때 응답에만 실리는 주문 키를 그 기기에 남겨(`snb-order-keys-v1`, 최근 30개, 저장소를 쓸 수 없으면 새로고침 전까지 메모리) 주문 확인을 열 때 보내고, 주문한 회원과 어드민은 키 없이 엽니다. 다른 기기에서는 비회원 주문 조회(`/orders/lookup`)로 주문번호와 이메일을 넣어 키를 받습니다. 주문 키가 생기기 전 주문은 예전처럼 엽니다(비회원 주문 조회로 찾아도 키를 붙이지 않아, 그 주문을 열던 기기가 막히지 않음). 다른 응답(목록·내 주문·상태 변경)에는 키를 싣지 않습니다.

로그인 세션은 회원 30일, 어드민 1일이 지나면 무효이고, 새로 로그인할 때 만료된 세션을 지웁니다. 만료를 두기 전에 저장된 어드민 토큰(문자열)은 무효라 한 번 다시 로그인합니다.

회원 비밀번호는 Mock DB에 SHA-256 해시로만 두고, 로그인 실패는 어느 칸이 틀렸는지 밝히지 않습니다. 로그인 뒤 돌아갈 주소(`?next=`)는 `/`로 시작하는 사이트 안 주소만 따릅니다.

## 어드민 매출 차트 (1.19.0)

- 대시보드의 '기간별 매출'은 주문 목록(`GET /api/orders`)에서 화면이 직접 집계합니다(`apps/admin/src/_pages/dashboard/model/sales.ts`의 `salesByPeriod`). 취소한 주문은 빼고 상품 금액(`amounts.goods`)만 더하며, 날짜는 한국 시간으로 가릅니다. 일별은 최근 14일, 월별은 최근 6개월이고 주문이 없는 기간도 0으로 보여 줍니다.
- 차트는 `@ant-design/charts`의 `Column`입니다(사용자 결정). 용량이 커서 `sales-card.tsx`가 `next/dynamic`(`ssr: false`)으로 대시보드에서만 따로 내려받습니다. 바깥 요청은 없고(오프라인 E2E가 확인), 쇼핑몰 번들에는 들어가지 않습니다.
- 접근성: 캔버스 차트는 화면 낭독기가 값을 읽을 수 없어, 차트를 `role="img"`와 요약 이름(기간·합계)으로 감싸고 같은 값을 표(`기간별 매출을 표로 보기`)로도 줍니다. 축 글자는 어드민 보조 글자색으로 진하게 했습니다.
- 차트가 처음 그려지면 `data-chart-ready`가 붙습니다. 시각 회귀(`pages.visual.ts`의 admin-dashboard)와 E2E가 이 표시를 기다립니다.

## 브라우저 저장값

- 장바구니·찜·최근 본 도검·로그인 토큰은 zustand `persist`로 localStorage에 둡니다. 서버 렌더와 어긋나지 않게 마운트 뒤에 불러옵니다(`skipHydration`, `useStoreHydrated`).
- 저장값이 깨져 있어도 화면이 멈추지 않게 불러올 때 모양을 확인합니다. 장바구니 배송 국가는 관세 표에 있는 국가만 받고, 계산할 때도 표에 없는 국가면 대한민국으로 계산합니다(`resolveDestination`).
- 다른 탭이 같은 키를 바꾸면 `storage` 이벤트로 그 저장소를 다시 불러옵니다(`shared/lib/sync-across-tabs.ts`). 이벤트는 바로 도착하므로, 탭을 오가며 바꿔도 나중에 저장한 탭이 앞 탭의 변경을 지우지 않습니다(두 탭이 같은 순간에 저장하는 경합까지 막지는 않음). 다른 탭이 저장소를 비우면 로그아웃 상태가 됩니다. 어드민 로그인 토큰도 같은 방식으로 다른 탭의 로그아웃을 따릅니다.
- 다른 탭(어드민·쇼핑몰)이 Mock 데이터(`snb-db-v1`)를 바꾸면 두 앱 모두 띄워 둔 쿼리를 다시 받아, 이미 열린 탭도 바뀐 가격·재고·관세율·주문을 바로 보여 줍니다.
- 담은 뒤 품절되거나 재고가 줄면 장바구니가 줄마다 알리고, 고치기 전에는 주문서로 가는 링크 대신 안내를 보여 줍니다(`useCartQuote`의 `stockIssue`·`blocked`).

## 대장간 (1.24.0)

화면은 `apps/shop/src/_pages/forge`, 규칙은 모두 `entities/forge/model/forge.ts`(React 없음, 비교 화면과 함께 씀)에 있습니다.

- 고른 설계의 원본은 화면 상태이고, 손을 멈추면 0.3초 뒤 주소(`?shape=…&length=…`)에 적습니다. 막대를 끄는 동안 계속 고치면 사파리가 `replaceState`를 막기 때문입니다. 주소의 값은 `parseDesign`이 목록·범위로 걸러 읽습니다.
- 무게와 균형점은 칼날을 80조각으로 나눠 밀도 × 단면으로 더하고(끝으로 갈수록 얇아짐), 코등이·손잡이·끝장식의 어림 무게를 지렛대처럼 얹은 값입니다. 기본 한손검이 약 1.1kg, 코등이 앞 12cm로 실제 아밍 소드의 흔한 범위에 들고, 시험이 이 범위를 지킵니다. 미스릴·오리하르콘·아다만타이트의 밀도는 지어낸 값이라 화면에도 적습니다.
- 부품을 더할 때는 `model/forge.ts`의 목록과 `Forge` 번역 키(`<묶음>_<값>`)를 한국어·영어에 함께 넣습니다.

## 도검 비교의 겹쳐 보기 (1.26.0)

`apps/shop/src/_pages/compare`. 그림은 `@snb/sword-art`의 `SwordOverlay`입니다.

- 부조와 같은 부품을 그린 뒤 SVG 필터로 색을 버리고 윤곽만 남기므로, 부품을 더하거나 고치면 겹쳐 보기도 따라 바뀝니다.
- 그림·눈금자·길이 막대는 `overlayFrame`이 준 같은 범위(mm)를 씁니다. 0은 코등이(칼날 밑동)입니다.
- 대장간의 설계는 주소의 `?mine=`에 대장간 주소의 ?뒤 값을 그대로 담아 넘기고, `parseDesign`으로 다시 읽어 범위 밖 값을 바로잡습니다. 가격·시대·날처럼 벼린 검에 없는 값은 표에 비워 둡니다.

## 검 이야기 (1.25.0)

`apps/shop/src/entities/tale/model/tales.ts`가 자료이고 화면은 `_pages/tales`입니다. 모두 서버 컴포넌트라 글이 화면 JS 묶음에 들어가지 않습니다. 도검 상세(클라이언트)에는 `taleOf`로 찾은 주소와 제목만 넘깁니다.

- 이야기를 더할 때는 시대순 자리에 넣고, 한국어·영어 글과 출처(`sources`)를 함께 적습니다. `swords`의 첫째가 대표 그림입니다.
- 사료에 있는 일은 `record`, 뒤의 이야기가 섞였으면 `mixed`, 입으로만 전하면 `legend`로 나눕니다. 확인되지 않은 것은 본문에도 그렇게 적습니다.

## 오류 화면

화면을 그리다 오류가 나면 쇼핑몰은 머리글·바닥글 안에 404와 같은 모양의 오류 화면(`_app/error`, 한국어·영어)을, 어드민은 관리 메뉴 안에 Ant Design `Result`를 보여 줍니다. 다시 시도(Next 16.4 `retry()`)와 첫 화면으로 가는 링크가 있고, 쇼핑몰은 오류를 `reportError`로 모니터링에 보냅니다. 루트 레이아웃까지 실패하면 `global-error`가 문서를 직접 그립니다.

## 할인

- 상품의 `discount`(`{ rate, startsAt?, endsAt? }`)로 정합니다. 날짜는 한국 시간 날짜(`YYYY-MM-DD`)이고, 시작일 0시부터 종료일 23:59:59까지 할인합니다. 둘 다 생략할 수 있습니다.
- 판매가는 `@snb/domain`의 `priceOf(sword, now)`로 계산합니다. 할인율은 1~90 정수, 할인가는 100원 단위 반올림입니다. 쇼핑몰의 가격 정렬·할인 거르기(`?sale=1`)·장바구니·관세 계산이 모두 같은 함수를 씁니다.
- 주문하면 Mock 서버가 그 시각의 할인가로 금액을 다시 계산하고, 할인한 줄에는 정가(`listPrice`)를 함께 남깁니다. 주문서는 고객이 본 결제 금액(`expectedTotal`)을 함께 보내고, 서버 계산과 다르면(할인 종료, 가격·관세율 변경) 주문하지 않고 409(`code: 'price-changed'`, 새 `total`)를 돌려줍니다. 주문서는 가격과 관세율을 새로 받아 바뀐 금액을 보여 주고, 고객이 다시 결제하면 주문합니다.
- 상품을 저장할 때 할인 값이 맞지 않으면 422(`fields.discount`)입니다. 날짜는 형식만이 아니라 달력에 있는 날인지(2월 30일, 평년 2월 29일 거절)도 봅니다.
- '지금'은 서버가 그린 HTML과 hydrate 결과가 같도록 처음에는 next-intl `now`(요청 시각)를 쓰고, 그 뒤에는 브라우저 시계를 분 단위로 씁니다(`shared/lib/use-now.ts`). 자정에 할인이 시작되거나 끝나도 새로고침 없이 바뀝니다.
- 줄 그은 정가(`del`)는 화면 낭독기가 읽지 않는 경우가 많아 '정가'·'할인가'를 숨긴 글자로 붙이고, 할인율도 글자로 보여 줍니다(색만으로 알리지 않음).
- 시드 버전 10에서 시드 도검 8점에 할인을 넣었습니다(1점은 시작 전). 예전 데이터에는 할인이 없을 때만 채우고, 어드민에서 정하거나 지운 할인은 그대로 둡니다.

## 테스트

| 종류 | 위치 | 명령 |
|---|---|---|
| 단위 | `packages/*/src/*.test.ts` | `pnpm test` (커버리지와 하한까지: `pnpm test:coverage`) |
| 컴포넌트 | 컴포넌트 옆 `*.test.tsx` | `pnpm test` |
| 스토리 | 컴포넌트 옆 `*.stories.tsx` | `pnpm test:storybook` (보기: `pnpm --filter @snb/shop storybook`) |
| E2E | `apps/*/e2e` | `pnpm build` 후 `pnpm --filter @snb/shop e2e` |

E2E는 `next start`(프로덕션 빌드)를 띄워 데스크톱·모바일(Pixel 7) 두 화면에서 실행합니다. 쇼핑몰은 3101, 어드민은 3102 포트를 씁니다(`E2E_PORT`로 바꿀 수 있음). `E2E_BASE_URL`을 주면 로컬 서버를 띄우지 않고 그 주소(배포된 사이트)를 검사합니다. 매 페이지에서 axe(WCAG 2.2 AA 태그)를 돌리고, 쇼핑몰은 가로 넘침도 검사합니다. 쇼핑몰 E2E는 어드민 서버도 함께 띄워 두 앱의 데이터 공유를 검사하므로, 쇼핑몰을 `ADMIN_ORIGIN=http://localhost:3102`로 빌드해야 합니다.

오프라인 검사(`apps/shop/e2e/offline.spec.ts`, `apps/admin/e2e/offline.spec.ts`)는 사이트 밖으로 나가는 요청을 모두 끊은 채 모든 화면과 주요 상태가 내용과 함께 뜨고 axe를 통과하는지, 바깥 요청이 하나도 없는지 봅니다.

- 쇼핑몰: 검의 회랑(분류·전설 금속·쪽 이동·찾기·빈 결과), 3D 진열장, 상세(부조 갤러리·관세 계산·후기·함께 볼 도검·없는 도검), 비교·연표·검 이야기·대장간·찜(빈 목록), 장바구니(빈 상태·관세)·주문서 오류·결제 완료·비회원 조회·없는 주문, 로그인·회원가입·내 계정, 한국어·영어 404, 영어 화면 전체
- 어드민: 로그인·대시보드·상품(찾기·수정·등록)·주문·회원·설정·404
- 서비스 워커를 막은 브라우저(`serviceWorkers: 'block'`)와 시드 JSON을 받지 못한 경우도 봅니다(1.16.1). 운영 주소를 검사할 때(`E2E_BASE_URL`)는 그 주소만 열어 둡니다.
- 실행 중에 부르는 바깥 API·CDN은 없고(Sentry는 DSN이 있을 때만), 글꼴도 저장소 파일이라 빌드에도 인터넷이 필요 없습니다(설치 제외).

스토리 테스트는 모든 스토리를 실제 브라우저(Chromium)에서 렌더링하고 axe를 돌립니다. 접근성 위반이 하나라도 있으면 실패합니다(`a11y: { test: 'error' }`).

### 시각 회귀 (1.16.2)

`apps/shop/e2e/pages.visual.ts`(주요 화면 15개를 데스크톱·모바일로, 한국어·영어·어드민)와 `stories.visual.ts`(쇼핑몰·어드민 Storybook의 모든 스토리, 데스크톱)가 Playwright `toHaveScreenshot`으로 기준 이미지(`apps/shop/e2e/__screenshots__`)와 비교합니다. `VISUAL=1`일 때만 들어가는 프로젝트(`visual-desktop`·`visual-mobile`)라 보통 E2E에는 들어가지 않습니다.

- 움직임 멈춤: 동작 줄이기(`reducedMotion: 'reduce'`, 화면 전환과 부조 스크롤 연출이 꺼짐) + `animations: 'disabled'` + 글자 커서 숨김. 할인 기간처럼 날짜에 따라 바뀌는 표시는 브라우저 시계를 2026-11-27 12:00(KST)로 고정합니다. 허용 차이는 픽셀의 1%입니다.
- 화면 글꼴이 운영체제 글꼴이라 기준 이미지는 Linux에서만 만들고 비교합니다(파일 이름에 운영체제를 붙이지 않음). CI는 Playwright 공식 이미지(`mcr.microsoft.com/playwright:v<버전>-noble`) 컨테이너 안에서 돌립니다. macOS에서 `pnpm check visual`은 건너뜁니다.
- 기준 이미지 만들기: CI를 손으로 돌려(`gh workflow run ci.yml --ref <브랜치> -f update-snapshots=true`) 결과물 `visual-baseline`을 받아 `apps/shop/e2e/__screenshots__`에 넣고 커밋합니다. 로컬에서는 colima로 Docker를 켜고 `pnpm visual:docker --update`(amd64 이미지, Apple Silicon에서는 느림)를 씁니다. 화면을 일부러 바꿨으면 같은 방법으로 다시 만듭니다.
- 실패하면 CI가 리포트와 차이 이미지(기대·실제·차이)를 `reports-visual` 결과물로 올립니다(7일).

### CI와 `pnpm check` (1.16.2)

`scripts/check.mjs`가 CI와 같은 검사를 같은 순서로 돌립니다. CI(`.github/workflows/ci.yml`)의 작업은 이 스크립트의 단계 하나씩을 부릅니다.

| 단계 | 내용 | CI 작업 |
|---|---|---|
| `quality` | `lint` → `format:check` → `typecheck` → `test:coverage` → 커버리지 표·로직 계층 80% | Lint · Format · Typecheck · Test |
| `storybook` | 모든 스토리 렌더링 + axe | Storybook |
| `build` | 두 앱 빌드(Storybook 포함, `ADMIN_ORIGIN` 기본 `http://localhost:3102`) → 번들 크기 | Build · Size |
| `e2e-shop` / `e2e-admin` | 프로덕션 빌드 E2E(`E2E_SHARD=1/3`처럼 나눔) | E2E (쇼핑몰 1/3~3/3) / E2E (어드민) |
| `visual` | 시각 회귀(Linux만) | 시각 회귀 |
| `lighthouse` | Lighthouse 기준(`--upload.target=filesystem`, 결과는 `.lighthouseci`) | Lighthouse |

- 커버리지 표(`scripts/coverage-summary.mjs`): 패키지마다 vitest의 `coverage-summary.json`을 모아 CI 작업 요약(`$GITHUB_STEP_SUMMARY`)에 씁니다. 로직 계층(앱의 `shared/lib`(테스트 도우미 제외)·`*/model`·`*/api`, `@snb/api`)은 문장 80% 미만이면 실패합니다. 패키지별 하한(`vitest.config.ts`)은 그대로입니다.
- CI의 작업 구성, 건너뛰는 조건, 캐시, 리포트는 [CI · 배포](ci-deploy.md#github-actions-githubworkflowsciyml)에 있습니다.

## 코드 스타일

- ESLint(`eslint.config.mjs`): Next.js 권장 규칙(Core Web Vitals, TypeScript, jsx-a11y, React Hooks)과 import 정렬. 순서는 react → next → 외부 패키지 → `@snb/` → `@/` → 상대 경로 → `import type` → CSS입니다. `pnpm lint`는 ESLint와 Steiger를 함께 돌립니다.
- Prettier(`.prettierrc.json`): 작은따옴표, 한 줄 120자. 문서(`*.md`)는 표를 손으로 맞춰 두어 제외합니다.
- husky: 커밋 전에 바뀐 파일에 ESLint·Prettier(lint-staged), 전체 타입 검사, 단위 테스트를 실행합니다.
- TypeScript는 6.0으로 고정합니다. typescript-eslint가 아직 7.0을 지원하지 않습니다.
- 주석(1.17.9~, 기준 2026-12-08): 소스(`apps/*/src`, `packages/*/src`)에는 신입 개발자도 따라 읽을 수 있게 "무엇을, 왜"를 한국어 `~입니다` 문장으로 적습니다. 함수·타입 위에는 `/** */`로 역할을, 본문에는 까닭이 필요한 줄(왜·규칙·주의점·낯선 문법) 위에만 `//`를 답니다. 단순 대입·단순 import·이름만 봐도 아는 줄에는 달지 않고, 데이터·생성 파일(시드, JSON, 자동 생성물)은 파일 맨 위 설명만 둡니다. 이미 있는 주석은 그대로 두고 새로 쓰거나 고치는 코드에만 적용하며, 코드를 고치면 주석도 함께 고칩니다.
  - 한글 웹 폰트 글자 수집(`scripts/build-fonts.mjs`)은 문자열·JSX 글자만 세므로 주석은 글꼴에 영향을 주지 않습니다.
  - Tailwind는 소스를 글자 그대로 훑으므로 주석에 실제로 쓰지 않는 유틸리티 클래스 이름을 예시로 적지 않습니다(CSS가 늘어남).
- React 19 문법: 이벤트 리스너처럼 "effect 안에서 부르지만 의존성으로 삼지 않을 함수"는 `useEffectEvent`(`packages/react-kit/src/use-storage-change.ts`), 마운트 때 한 번 DOM을 만지는 일은 ref 콜백(`recent-swords.tsx`의 초점 이동), 폼 오류 요약과 초점 이동은 `useFormErrors`(`shared/ui/error-summary.tsx`), 같은 요청을 두 번 보내지 않는 잠금은 `useSubmitLock`(`@snb/react-kit`)을 씁니다. 화면 전환은 React `<ViewTransition>`입니다(아래 '품질 예산'의 화면 전환).

## 언어 (next-intl)

- 쇼핑몰만 한국어와 영어를 지원합니다. 한국어는 지금 주소(`/`), 영어는 `/en` 아래입니다(`localePrefix: 'as-needed'`). 브라우저 언어로 자동 이동하지 않습니다.
- `src/proxy.ts`(Next 16의 미들웨어)가 언어 경로를 처리합니다. `/admin`, `/storybook`, `/api`, 정적 파일은 건드리지 않습니다.
- 라우트는 `src/app/[locale]/` 아래에 있고, 화면 글은 `shared/i18n/messages/{ko,en}.json`에 있습니다. 앱 안 이동에는 `next/link` 대신 `@/shared/i18n`의 `Link`·`useRouter`를 씁니다(`/en`을 알아서 붙임).
- 도검의 영어 글은 `packages/mocks/src/seed-en.ts`에 있고 `Sword.translations.en`으로 붙습니다. 화면은 `localizeForLocale`로 바꿔 보여 주며, 예전에 저장된 Mock 데이터에 번역이 없으면 Mock DB가 읽을 때 같은 id의 시드 번역을 채우고, 그것도 없으면(어드민에서 새로 만든 도검) 한국어 원문을 씁니다. 주문 영수증의 영어 이름은 주문할 때 남긴 `nameEn`을 쓰고, 남기기 전 주문은 Mock API가 돌려줄 때 지금 도검 목록에서 채웁니다. 어드민 상품 수정 화면의 "영어(English)" 카드에서 영어 글을 고칩니다. 모두 비우면 `translations`를 빈 객체로 저장해, 시드 번역으로 되돌아가지 않고 한국어 원문을 보여 줍니다.
- 금액은 한국어 `1,234원`, 영어 `₩1,234`로, 국가 이름·주문 상태·허가 안내도 언어에 맞춥니다(`@snb/domain`의 `i18n.ts`).
- 머리글의 언어 링크는 지금 주소와 검색 조건을 그대로 두고 언어만 바꿉니다. 링크 글자는 그 언어로 쓰고 `lang`·`hrefLang`을 붙입니다. 페이지마다 `hreflang` 대체 주소를 알립니다.
- 시드 도검 상세, 장바구니, 주문서는 언어마다 정적으로 만듭니다(`setRequestLocale`).
- 테스트는 `renderWithProviders(ui, { locale })`로 번역을 감싸고, Storybook은 도구 막대에서 언어를 바꿉니다.

## 서버 렌더링

- 상품 목록과 상세는 서버가 시드 데이터로 먼저 그립니다. 첫 화면과 검색 엔진에 내용이 바로 보이고, 자바스크립트 없이도 읽을 수 있습니다(E2E로 확인).
- 브라우저에서는 TanStack Query의 `initialData`로 받아 바로 보여 준 뒤, `initialDataUpdatedAt: 0`이라 곧바로 Mock API에서 다시 받아 어드민에서 바꾼 값으로 바꿉니다.
- 시드 도검 상세는 빌드할 때 정적으로 만듭니다(`generateStaticParams`). 어드민에서 새로 만든 도검은 브라우저에서 불러옵니다. 시드에 없는 주소는 서버 HTML이 빈 화면이라 `noindex`로 색인을 막습니다(응답은 200, 브라우저에서 찾지 못하면 '찾는 도검이 벽에 없습니다').
- 찾기·정렬은 GET 폼(`next/form`)이라 결과가 주소(`?q=&sort=`)에 남습니다.

## RSS 피드

- 주소: 한국어 `/feed.xml`, 영어 `/en/feed.xml`(RSS 2.0). 쇼핑몰 모든 화면의 `<head>`에 `<link rel="alternate" type="application/rss+xml">`가 들어갑니다(`languageAlternates`의 `types`, Next.js Metadata `alternates.types`).
- 항목: ① 버전별 변경 기록(`CHANGELOG.md`의 `## x.y.z - 날짜` 절, 1.0.0 이상, 링크는 GitHub 릴리스) ② 새로 들어온 도검(`seedAddedIn`이 같은 도검을 시드 버전별로 묶고, 그 시드 버전이 CHANGELOG에 처음 적힌 절의 날짜를 씀). 최신 30개만 냅니다.
- 구현: `apps/shop/src/_app/seo/`의 `changelog.ts`(파서), `feed.ts`(RSS 만들기), `feed-route.ts`(빌드할 때 저장소 맨 위 `CHANGELOG.md`를 찾아 읽는 라우트 핸들러). 라우트는 `src/app/feed.xml/route.ts`, `src/app/en/feed.xml/route.ts`이고 `force-static`이라 빌드 때 한 번 만들어집니다. 서버 코드라 화면 JS 묶음(크기 예산)에 들어가지 않습니다.
- 새 버전을 올릴 때 따로 할 일은 없습니다. CHANGELOG에 `## x.y.z - YYYY-MM-DD` 절과 첫 문단(없으면 첫 목록 항목)을 쓰면 다음 빌드의 피드에 실립니다. 도검 추가는 `seed-bundle.ts`의 `ADDED_IN`에 등록한 시드 버전을 CHANGELOG에도 "시드 버전 N"으로 적어야 날짜가 맞게 나옵니다(없으면 가장 오래된 릴리스 날짜).
- 검사: 단위 테스트(`changelog.test.ts`, `feed.test.ts`, `metadata.test.ts`)와 E2E(`e2e/feed.spec.ts`).

## 한글 글꼴 다시 만들기

보관용 한글 글꼴(SnbBatang, Storybook 미리보기용)은 화면에 쓰인 글자만 담은 서브셋입니다. 쇼핑몰이 읽는 소스(`apps/shop/src`와 `packages/domain` 등 `scripts/fonts/config.json`의 `scan`)에 새 한글이 들어오면 단위 테스트(`fonts.test.ts` → `node scripts/build-fonts.mjs --check`)가 빠진 글자를 알리며 실패합니다.

- 먼저 그 문구가 쇼핑몰에 필요한지 봅니다. 어드민에서만 쓰는 문구는 `packages/domain`이 아니라 어드민 화면 슬라이스에 둡니다(1.19.0의 주문 이력 '고객'·'시스템'이 그랬음).
- 다시 만들 때는 `pnpm --filter @snb/shop fonts`입니다. 마지막 단계(이름표 바꾸기)가 파이썬의 fontTools·brotli를 씁니다. Homebrew의 python3처럼 패키지 설치가 막힌 환경에서는 가상 환경을 만들고 `FONTS_PYTHON`으로 알려 줍니다.

```bash
python3 -m venv ~/.venvs/snb-fonts && ~/.venvs/snb-fonts/bin/pip install fonttools brotli
FONTS_PYTHON=~/.venvs/snb-fonts/bin/python pnpm --filter @snb/shop fonts
```

- 스크립트는 시작할 때 이 도구가 있는지 먼저 확인하고, 없으면 글꼴 파일을 바꾸지 않고 멈춥니다(1.20.0 전에는 마지막 단계에서 실패해 파일이 반쯤 바뀐 채 남았음). 같은 입력이면 결과 파일은 같습니다.

## 도검별 공유 이미지

`apps/shop/public/og/swords/<slug>.jpg`(1200×630)는 부조 그림의 SVG 필터 때문에 실제 브라우저로 그려 저장합니다. 바탕은 목록의 상품 칸과 같은 연한 회색(`#ebebeb`), 글자는 본문색(`#111`)입니다(1.19.1에서 개편 전 석고색 `#dddcd7`에서 바꿔 374장을 다시 만듦). 시드 도검이 바뀌면 프로덕션 서버를 띄우고 `node scripts/generate-og.mjs http://localhost:3101`을 `apps/shop`에서 실행합니다. 새로 더한 도검만 만들 때는 `--missing`을 붙입니다(이미 있는 이미지는 그대로). 한 점만 다시 만들 때는 `--only=<slug>`를 붙입니다. 사진이 있는 도검은 갤러리 첫 사진이 들어갑니다. 파일이 빠지면 단위 테스트가 실패합니다.

## 상품 사진 (1.23.0)

도검은 사진이 있으면 사진으로, 없으면 부조로 보여 줍니다. 사진은 두 곳에서 옵니다: 저장소 폴더에 넣은 **폴더 사진**과 어드민 상품 수정에서 올린 **올린 사진**(`sword.images`). 폴더 사진이 앞에 옵니다.

**폴더에 사진 넣기(코드 수정 없음)**

1. `sword-photos/폴더이름.csv`에서 도검의 폴더 이름(slug)을 찾습니다(예: 쌍수도 → `ssangsudo`).
2. `sword-photos/<slug>/`에 `1.png`, `2.png`…를 넣습니다. png·jpg·webp를 받고, 이름의 숫자 순서대로 보입니다. 바탕이 투명한 PNG가 칸에 가장 잘 어울립니다.
3. `pnpm photos`를 실행합니다(`pnpm dev`도 시작할 때 한 번 실행). 개발 서버가 켜져 있으면 바로 반영됩니다.
4. 공유 이미지를 사진으로 바꾸려면 프로덕션 서버를 띄우고 `apps/shop`에서 `node scripts/generate-og.mjs http://localhost:3101 --only=<slug>`를 실행합니다.
5. 사진을 빼려면 파일이나 폴더를 지우고 `pnpm photos`를 다시 실행합니다(결과 파일도 지워지고 부조로 돌아감).

- 스크립트(`scripts/sync-photos.mjs`)가 만드는 것: `apps/shop/public/photos/swords/<slug>/<n>.webp`(긴 변 1600px 안)와 `<n>-sm.webp`(480px 안), `apps/admin/public/photos/swords/<slug>/<n>-sm.webp`, 목록 `packages/sword-art/src/photos.generated.ts`(사진마다 원본 해시와 크기, 대표 사진 순번). 원본·결과 파일·목록을 모두 커밋합니다. 원본이 그대로면(해시 비교) 다시 만들지 않습니다.
- 대표 사진(목록 카드·장바구니·어드민 표)은 폴더 사진 가운데 가로 4 : 세로 5 칸에 비율이 가장 가까운 한 장을 자동으로 고릅니다. 직접 정하려면 폴더에 `cover.png`(jpg·webp)를 넣습니다(대표로만 쓰고 갤러리에는 넣지 않음, 결과 파일 `cover.webp`·`cover-sm.webp`). 폴더 사진이 없으면 올린 사진의 첫 장입니다.
- 화면 코드는 `@snb/sword-art`의 `swordPhotos(sword, base)`·`swordCoverPhoto(sword, base)`·`folderPhotos(slug, base)`를 씁니다. `base`는 앱의 주소 앞부분입니다(쇼핑몰 `''`, 어드민 `SITE.basePath`).
- 쓰이는 곳: 쇼핑몰 상세 갤러리, 목록 카드, 장바구니, 공유 이미지(갤러리 첫 장), 어드민 상품 목록과 상품 수정의 사진 칸. 도검 비교는 같은 축척으로 길이를 견주므로 부조를 씁니다.
- 폴더 사진의 대체 텍스트는 "쌍수도 상품 사진 1"처럼 이름과 순번입니다. 카드·장바구니·어드민 표의 그림은 옆의 이름이 같은 내용을 전하므로 장식(`alt=""`)입니다.
- `next/image`는 쇼핑몰 JS를 약 37 kB 늘려 예산을 넘기므로 `<picture>`와 `<img>`를 씁니다.
- 검사: 폴더와 목록이 다르거나(사진을 넣고 `pnpm photos`를 잊음), 결과 파일이 빠지거나, 폴더 이름이 시드의 slug가 아니면 단위 테스트(`apps/shop/src/entities/sword/model/photo-folder.test.ts`)가 실패합니다. 도검을 더하면 `pnpm --filter @snb/shop exec vitest run src/entities/sword/model/photo-folder.test.ts -u`로 안내 표(`폴더이름.csv`)를 다시 만듭니다.
- 새 사진을 넣으면 README 출처 표에 저작자·라이선스를 적습니다.

## 성능 (Lighthouse, 모바일)

| 화면 | 성능 | FCP·LCP | TBT | CLS | 받는 양 |
|---|---|---|---|---|---|
| 검의 회랑 | 100 | 1.24초 | 52ms | 0 | 749 KB |
| 쌍수도 상세 | 100 | 1.00초 | 53ms | 0 | 718 KB |
| 우치가타나 상세(영어) | 100 | 0.97초 | 50ms | 0 | 729 KB |
| 장바구니 | 100 | 0.93초 | 38ms | 0 | 706 KB |
| 도검 연표 | 100 | 1.05초 | 12ms | 0.001 | 782 KB |

운영 주소(0.15.1, 당시 Vercel 서버 모드)에서 2026-11-16에 3회씩 잰 중앙값이고, 접근성·권장 사항·SEO는 모든 화면 100점입니다. 어드민은 검색 노출을 막아(noindex) SEO 점수가 낮은 것이 정상입니다.

- 글꼴(지금 화면은 운영체제 한글 글꼴이라 아래는 KoPub바탕을 쓰던 때의 기록, README '웹 폰트'): 측정 당시 한글 KoPub바탕은 화면 글자 파일과 나머지 조각으로 나눠 받았습니다. 그 전에 한글 웹 글꼴(Noto Serif KR) 조각 10여 개(약 700 KB)를 그대로 받을 때는 성능 62\~70, FCP 4\~5초였습니다. 0.17.0에서 쓰지 않는 Spectral 700과 한국어 화면의 Pirata One 미리 받기를 빼 한국어 화면의 글꼴이 7개 261 KB → 5개 237.5 KB(로컬 측정), 1.4.0에서 도검 설명·이야기에만 쓰인 글자를 상세 글자 파일(55.4 kB)로 나눠 화면 글자 파일이 155.5 → 117.7 kB가 되었습니다(상세 글자 파일은 도검 상세만 받음, E2E로 확인).
- 상호작용: 검의 회랑 카드 → 상세 hero 전환에서 가장 긴 프레임이 CPU 4배 감속 기준 1,437ms였다가, 0.17.0의 SSGOI 복제 패치로 146ms(동작 줄이기 1,404 → 180ms)가 되었습니다(1.18.0부터는 브라우저의 View Transitions가 부조를 사진으로 찍어 옮기므로 복제 자체가 없습니다). 긴 애니메이션 프레임(LoAF)과 CPU 프로파일로 잽니다.
- 메모리: 벽↔상세 hero 왕복 22회, 연표↔상세 fade 10회, 동작 줄이기 10회 뒤 GC해도 DOM 노드·이벤트 리스너 수가 그대로였습니다(2026-11-16). 잴 때는 `waitForFunction`이 요소를 돌려받지 않게 합니다(돌려받은 핸들이 떠난 화면을 붙잡아 누수처럼 보임).
- Mock DB: 저장한 뒤에는 요청마다 localStorage(약 270 KB)를 다시 읽지만 한 번에 1ms 안팎이라, 요청마다 일부러 둔 지연(250ms)보다 훨씬 작습니다.

## 접근성 점검 (KWCAG 2.2)

axe를 통과해도 KWCAG 준수는 아니므로 다음을 직접 확인했습니다.

| 항목 | 처리 |
|---|---|
| 5.1.1 대체 텍스트 | 상세 부조는 `role="img"`와 설명, 목록 부조는 이름·가격 글자가 있어 장식으로 숨김 |
| 5.3.1 표 구성 | 장바구니 표에 `caption`, `th scope` |
| 5.4.1 색 무관 인식 | 주문 상태·허가 여부를 색 점과 글자로 함께 표시 |
| 5.4.3 명도 대비 | 쇼핑몰 글자색 5.35:1 이상. 어드민은 Ant Design 기본값 중 대비가 모자란 토큰(primary, 보조 글자)을 진하게 바꿈 |
| 6.1.1 키보드 | 가로로 넘치는 어드민 표는 초점을 받는 영역(`ScrollRegion`)으로 감쌈. ColorPicker는 버튼을 트리거로 써서 레이블과 연결 |
| 6.1.2 초점 이동 | 장바구니 줄 삭제·찜 해제로 버튼이 사라지면 다음 항목의 같은 버튼, 모두 지우면 빈 목록 안내로 초점을 옮김(`useRemovalFocus`). 내 주문 취소는 확인 버튼 → 처음 버튼·목록 제목으로 |
| 6.1.3 조작 가능 | 링크·버튼 높이 44px(`min-h-11`), 오류 요약 링크 24px 이상 |
| 6.4.1 반복 영역 건너뛰기 | 두 앱 모두 "본문 바로가기" |
| 6.4.2 제목 | 화면마다 제목. 404는 "이 자리에는 아무것도 새겨져 있지 않습니다 · Sword & Blade"(없는 주소를 받는 `[...rest]` 페이지의 메타데이터) |
| 7.1.1 기본 언어 | `lang="ko"`, 영문 이름에 `lang="en"` |
| 7.3.1 오류 정정 | 오류 요약(초점 이동, 칸으로 가는 링크), `aria-invalid`, `aria-describedby`. 후기 폼은 틀린 칸(별점 묶음·내용)에 오류를 잇고 그 칸으로 초점 |
| 상태 메시지 | 갤러리 위치·결제 예정 금액·결제 완료·찾기 결과 수는 `role="status"`(polite). 암시 값과 겹치는 `aria-live`·`aria-atomic`은 쓰지 않음 |
| 7.3.4 반복 입력 | 주문서에 `autocomplete` |
| 6.2.2 정지 | `prefers-reduced-motion`에서 전환 효과를 끔 |

### 화면낭독기 구조

Playwright로 접근성 트리(화면낭독기가 읽는 구조)를 뽑아 확인했습니다. 랜드마크(banner, navigation, search, main, contentinfo), 페이지마다 h1 하나와 h2 영역, 모든 입력의 이름, 부조 그림의 설명이 맞게 읽힙니다.

VoiceOver로 직접 들어 보는 점검은 사람이 해야 합니다. 다음을 확인합니다.

- 첫 화면에서 Tab 한 번에 "본문 바로가기"가 읽히고, 누르면 본문으로 이동하는가
- 로터(VO+U)의 제목·랜드마크 목록만으로 화면 구조를 알 수 있는가
- 찾기 결과 수, 장바구니 담기 알림, 결제 예정 금액이 바뀔 때 읽히는가
- 주문서 오류 요약으로 초점이 옮겨지고, 링크를 누르면 해당 칸으로 가는가
- 어드민 표(상품·주문)의 머리글이 칸마다 함께 읽히는가

## 품질 예산

- **접근성 린트:** `eslint-config-next`는 jsx-a11y 규칙을 몇 개만 켭니다. 루트 `eslint.config.mjs`에서 이미 등록된 플러그인의 recommended 규칙을 모두 켭니다. 가로 스크롤용 `role="region"` + `tabIndex={0}`은 허용합니다.
- **번들 분석:** `pnpm --filter @snb/shop analyze`·`pnpm --filter @snb/admin analyze`가 어떤 모듈이 어느 경로의 번들에 실리는지 보여 주는 화면을 띄웁니다. Turbopack 빌드라 webpack용 `@next/bundle-analyzer`는 쓰지 않고 Next.js 내장 `next analyze`를 씁니다(결과만 저장하려면 `--output`).
- **번들 크기:** `pnpm --filter @snb/shop size`가 쇼핑몰 전체 JS 540 kB, CSS 12 kB(gzip)를 넘으면 실패합니다. 기준은 `apps/shop/.size-limit.json`에 있고, 예산은 올리지 않습니다.
  - 슬라이스 공개 API(`index.ts`)로 내보낸 모듈은 그 슬라이스를 가져오는 화면 묶음마다 들어갑니다. 한 화면에서만 쓰는 컴포넌트는 그 페이지 슬라이스에 두고, 화면에 들어가는 공통 모듈에는 다른 곳에서만 쓰는 코드(예: 할인 입력 검증 `discount-validation.ts`)를 섞지 않습니다.
  - 도검 목록 전체가 화면 묶음에 다시 들어오면 약 100 kB가 늘어 검사가 실패합니다(위 'Mock API').

  | 버전 | JS 예산·실제 | 까닭 |
  |---|---|---|
  | 0.12.0 | 예산 520 → 550 kB | 화면 전환(SSGOI, 약 31 kB) |
  | 1.1.0 | 예산 550 → 575 kB | 도검 34점(브라우저 Mock API가 쓰는 시드 데이터, 약 18 kB) |
  | 1.4.0 | 실제 571 → 463 kB, 예산 490 kB | 시드를 화면 묶음 밖(시드 JSON)으로 옮김. 도검 목록이 다시 들어오면 알 수 있게 낮춤 |
  | 1.15.1 | 실제 515.8 kB, 예산 520 kB | API 요청을 Zodios로 바꾸며 axios·zod 3이 함께 들어와 약 40 kB 늘어남(사용자 승인) |
  | 1.16.2 | CSS 11.98 → 8.41 kB(예산 12 kB 그대로) | 화면에 쓰지 않던 SnbBatang `@font-face`(unicode-range 목록, gzip 약 3.5 kB)와 나머지 글자 조각 CSS 붙이기(`RestFonts`)를 루트 레이아웃에서 뺌. 화면 글꼴은 운영체제 산세리프라 그림은 같고, 글꼴 파일과 `pnpm --filter @snb/shop fonts`는 Storybook 미리보기용으로 남음 |
  | 1.16.5 | 예산 520 → 540 kB | zod 4 보안 갱신(사용자 결정, 2026-12-05) |
  | 1.18.0 | 실제 538.73 → 509.32 kB(예산 540 kB 그대로) | 화면 전환을 SSGOI에서 React `<ViewTransition>`으로 바꿈 |

- **화면 전환(React `<ViewTransition>`, 1.18.0~):** 브라우저의 View Transitions API를 React가 감싼 것입니다. Next.js 16 App Router에서는 설정 없이 동작합니다(`next.config.ts`를 바꾸지 않음). 1.17.9까지 쓰던 SSGOI(`@ssgoi/react`)와 패치(`patches/@ssgoi__core@7.5.0.patch`)는 지웠습니다.
  - 화면 경계: `_app/transitions/route-boundary.tsx`의 `RouteBoundary`가 루트 레이아웃의 `main` 안에서 화면을 감쌉니다. 주소(경로)가 바뀌면 `key`가 바뀌어 떠나는 화면에는 exit, 새 화면에는 enter가 붙고, 모양은 `globals.css`의 `::view-transition-old(.page-fade)`·`::view-transition-new(.page-fade)`입니다(떠나는 화면 180ms, 새 화면 320ms). 검색 조건(`?category=` 등)만 바뀌면 전환하지 않습니다.
  - 경계에 Suspense를 두지 않습니다. 자바스크립트 없이 열어도 화면이 보여야 하고, 경계 안의 `notFound()`가 404로 응답해야 합니다. 404 화면도 경계 안에 둡니다.
  - 부조 전환: 목록 카드(`SwordTile`)와 상세 갤러리(`sword-gallery.tsx`, 전체 보기일 때)의 부조를 같은 이름(`entities/sword`의 `swordTransitionName(slug)`)의 `<ViewTransition share="sword-morph">`로 감쌉니다. 자리와 크기는 브라우저가 계산하고 CSS는 빠르기만 정합니다(`::view-transition-group(.sword-morph)`, 520ms).
  - 한 화면에 같은 전환 이름이 둘이면 브라우저가 전환을 통째로 건너뜁니다. 한 화면에 같은 도검 카드가 두 번 나오면(함께 볼 도검과 최근 본 도검) 아래쪽 카드는 이름을 달지 않습니다(`SwordTile`의 `heroSource={false}`).
  - 언어 바꾸기는 `<a>`로 문서를 새로 받습니다(루트 레이아웃의 `lang`과 번역 제공자가 바뀌므로).
  - 스크롤은 Next.js가 맡습니다. 새 화면은 맨 위에서 열고, 뒤로 가면 보던 자리로 돌려놓으며, 새로고침하면 브라우저가 위치를 되살립니다(E2E가 확인). 브라우저의 뒤로·앞으로 가기는 전환 없이 바로 바뀝니다.
  - 동작 줄이기(`prefers-reduced-motion`)면 `globals.css`가 전환의 애니메이션을 끕니다(`::view-transition-group(*)` 등). View Transitions를 지원하지 않는 브라우저에서도 움직임 없이 바로 바뀝니다.
  - 전환 중에도 화면을 누를 수 있게 `::view-transition { pointer-events: none }`을 둡니다.
  - E2E의 접근성 검사는 전환이 끝난 뒤(`waitForPageTransition`, `::view-transition-…` 가상 요소의 애니메이션이 남지 않을 때) 합니다.
- **Lighthouse:** `pnpm --filter @snb/shop lhci`가 첫 화면·도검 상세·연표·영문 상세를 데스크톱 기준 3번씩 재서 성능 90·접근성 100·권장 사항 95·SEO 90점, LCP 2.5초·TBT 200ms·CLS 0.1 이하인지 확인합니다. 기준은 `apps/shop/lighthouserc.json`에 있습니다. 로컬에서는 canonical이 배포 주소를 가리켜 SEO가 92점으로 나옵니다.

두 검사 모두 프로덕션 빌드가 먼저 있어야 합니다. CI는 번들 크기를 빌드 작업(Build · Size)에서, Lighthouse를 빌드가 끝난 뒤 E2E와 나란히 돌립니다.

## 모니터링

쇼핑몰(`apps/shop`)은 `instrumentation-client.ts`에서 `_app/monitoring`을 켜고, Sentry와 web-vitals는 나중에 따로 받습니다. Sentry는 페이지를 다 받은 뒤(load) 브라우저가 한가할 때 받고, load가 10초 안에 오지 않으면 그때 바로 받습니다.

| 환경 변수 | 내용 |
| --- | --- |
| `NEXT_PUBLIC_SENTRY_DSN` | 있으면 처리하지 못한 오류와 나쁜(poor) Web Vitals를 Sentry로 보냅니다. 없으면 Sentry를 번들에 넣지 않고, 개발 모드에서 Web Vitals를 콘솔에만 찍습니다 |

- Sentry에는 오류 내용만 보내고 사용자 정보·쿠키·헤더·쿼리 문자열, 방문 기록(세션), 이동·클릭 기록(브레드크럼), 콘솔 기록은 모으지 않습니다. 오류에 붙는 콜백 인수와 Error가 아닌 일반 객체로 거부된 Promise의 필드 값(`extra.__serialized__`), 주소의 `#` 뒤도 보내기 전에 지웁니다. Sentry를 받기 전에 난 오류는 최대 20개까지 모아 두었다가 처리되지 않은 오류로 보냅니다.
- 쓰는 함수만 `sentry.ts`에서 다시 내보내 약 31 kB(gzip)로 받습니다. 모듈 전체를 불러오면 리플레이·피드백까지 들어가 140 kB가 됩니다.
- 브라우저 오류만 모읍니다. 서버가 없는 정적 배포(Cloudflare Pages)라 서버 오류는 없습니다.
