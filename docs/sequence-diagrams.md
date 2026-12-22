# 시퀀스 다이어그램

Sword & Blade의 주요 흐름입니다. 백엔드 대신 브라우저의 Mock API(MSW)가 응답하며, 쇼핑몰과 어드민이 한 주소에서 같은 Mock DB를 함께 씁니다. 운영(Cloudflare Pages 정적 배포)은 어드민 파일을 쇼핑몰 사이트의 `/admin` 아래에 함께 올리고, 로컬 서버 모드는 쇼핑몰이 `/admin`을 어드민 앱으로 넘깁니다(multi-zones `rewrites`). 어느 쪽이든 같은 출처입니다.

## 1. Mock API 시작 (서비스 워커와 페이지 안 모드)

첫 API 요청 전에 한 번만 일어납니다(`packages/mocks/src/browser.ts`의 `startMockApi`, 앱의 `shared/api/client.ts`).

```mermaid
sequenceDiagram
    participant 화면 as 화면 (@snb/api 클라이언트)
    participant 시작 as startMockApi
    participant 시드 as 시드 JSON<br/>(/mock-seed.json, 빌드 때 만든 정적 파일)
    participant DB as Mock DB<br/>(localStorage snb-db-v1)
    participant 워커 as MSW 서비스 워커

    화면->>시작: 첫 요청 전에 준비를 기다림
    시작->>시드: GET (같은 사이트)
    alt 시드를 받지 못함
        시작-->>화면: 실패. 서버가 그린 목록·상세는 그대로 두고<br/>'불러오지 못했습니다'와 다시 시도 버튼
    else 시드를 받음
        시작->>DB: 저장된 값이 있으면 읽고(시드 버전이 낮으면 migrateSeed),<br/>없으면 시드로 시작
        시작->>워커: 등록·시작 (제한 시간 안에)
        alt 서비스 워커가 켜짐
            시작-->>화면: 준비 끝. 요청은 XHR로 나가고 워커가 가로챔
        else 등록 거부(쿠키 차단 등)·시간 초과
            시작->>시작: 한 번만 새로고침해 다시 시도(sessionStorage 표시)
            시작-->>화면: 그래도 안 되면 InPageFetch를 돌려줌.<br/>같은 핸들러가 페이지 안에서 답하고 네트워크로 나가지 않음
        end
    end
```

## 2. 쇼핑몰과 어드민이 데이터를 함께 쓰는 방식

```mermaid
sequenceDiagram
    actor 운영자
    actor 손님
    participant 쇼핑몰 as 쇼핑몰 (apps/shop)
    participant 어드민 as 어드민 (apps/admin, basePath /admin)
    participant 워커 as Mock API<br/>(MSW 워커 또는 InPageFetch)
    participant DB as Mock DB<br/>(localStorage snb-db-v1, 사진은 IndexedDB)

    손님->>쇼핑몰: / 열기 (인트로에서 [쇼핑몰 입장하기])
    쇼핑몰->>워커: GET /api/swords
    워커-->>쇼핑몰: 도검 목록
    운영자->>어드민: /admin 열기 (같은 출처), 데모 계정으로 로그인
    어드민->>워커: POST /api/admin/login
    워커-->>어드민: 어드민 토큰 (1일 뒤 만료)
    운영자->>어드민: 가격·재고·관세율 수정
    어드민->>워커: PUT /api/swords/:id (Bearer 어드민 토큰)
    워커->>DB: 저장
    DB-->>쇼핑몰: storage 이벤트 (다른 탭이 snb-db-v1을 바꿈)
    쇼핑몰->>쇼핑몰: 띄워 둔 쿼리를 모두 낡은 것으로 표시 (useEffectEvent 리스너)
    쇼핑몰->>워커: GET /api/swords (다시 받기)
    워커->>DB: 읽을 때마다 저장소를 다시 읽음
    워커-->>쇼핑몰: 바뀐 가격·재고 (새로고침 없이 반영)
```

## 3. 관세 미리 계산과 주문

```mermaid
sequenceDiagram
    actor 손님
    participant 장바구니 as 장바구니·주문서
    participant 계산 as estimateCustoms<br/>(packages/domain)
    participant 워커 as Mock API<br/>POST /api/orders
    participant DB as Mock DB

    손님->>장바구니: 배송 국가 선택
    장바구니->>계산: 담은 도검(할인 적용 판매가), 배송 국가, 관세 설정
    계산->>계산: 출고지별로 묶어 배송 1건씩 (배송비)
    계산->>계산: 출고지 = 배송 국가면 세금 없음
    계산->>계산: 물품가격으로 면세 한도 판단 → 과세가격(CIF/FOB) → 관세·부가세 (10원 미만 버림)
    계산-->>장바구니: 출고지별 내역과 합계
    손님->>장바구니: 주문 (칼날 15cm 이상 진검이면 허가 안내 확인)
    장바구니->>워커: 주문 본문 + 고객이 본 결제 금액(expectedTotal)
    워커->>워커: 수량(도검마다 1~5 정수) 검사 → 재고 확인 → 받는 분·배송 국가·허가 확인의 칸별 오류(422)
    alt 판매 종료·재고 부족
        워커-->>장바구니: 409 out-of-stock (도검, 남은 재고)
        장바구니->>장바구니: 상품을 다시 받아 어느 도검인지 알리고 장바구니로 안내
    else 서버가 다시 계산한 금액이 expectedTotal과 다름
        워커->>계산: 주문 시각의 판매가로 다시 계산
        워커-->>장바구니: 409 price-changed (새 금액)
        장바구니->>장바구니: 가격·관세율을 다시 받아 바뀐 금액을 보여 주고 다시 확인받음
    else 통과
        워커->>계산: 주문 시각의 판매가로 다시 계산 (화면이 보낸 금액은 쓰지 않음)
        워커->>DB: 주문 저장과 재고 차감을 한 번에 (허가 대상이면 permit-review, 아니면 paid).<br/>이력의 첫 줄 { status, at, by: customer }도 함께 남김
        워커-->>장바구니: 201 주문번호·금액·주문 키(accessKey)
        장바구니->>장바구니: 주문 키를 이 기기에 남김 (snb-order-keys-v1, 최근 30개)
    end
```

## 4. 주문 확인과 비회원 주문 조회

주문번호(`SNB-날짜-순번`)는 짐작하기 쉬워, 그것만으로는 받는 분 정보를 열지 않습니다.

```mermaid
sequenceDiagram
    actor 손님
    participant 화면 as 주문 확인·주문 조회 화면
    participant 워커 as Mock API
    participant DB as Mock DB

    손님->>화면: /orders/<주문번호> 열기
    화면->>워커: GET /api/orders/:id<br/>(이 기기에 남긴 주문 키가 있으면 X-Order-Key, 로그인했으면 Bearer 토큰)
    alt 주문 키가 맞음 · 주문한 회원 · 어드민
        워커-->>화면: 주문 (주문 키는 빼고)
    else 그 밖
        워커-->>화면: 404 (있는 주문인지도 알리지 않음)
        손님->>화면: 비회원 주문 조회: 주문번호 + 주문할 때 쓴 이메일
        화면->>워커: POST /api/orders/lookup
        워커->>DB: 주문번호와 이메일이 모두 맞는 주문 찾기
        alt 맞음
            워커-->>화면: { id, accessKey }
            화면->>화면: 주문 키를 이 기기에 남기고 주문 확인으로 이동
        else 틀림
            워커-->>화면: 404 (무엇이 틀렸는지 밝히지 않음)
        end
    end
```

## 5. 회원 로그인과 내 주문

```mermaid
sequenceDiagram
    actor 손님
    participant 쇼핑몰 as 로그인 화면
    participant 워커 as Mock API
    participant DB as Mock DB

    손님->>쇼핑몰: 이메일, 비밀번호
    쇼핑몰->>워커: POST /api/auth/login
    워커->>DB: SHA-256 해시 비교
    alt 틀림
        워커-->>쇼핑몰: 401 어느 칸이 틀렸는지 밝히지 않는 안내
        쇼핑몰-->>손님: 오류 요약으로 초점 이동 (useFormErrors)
    else
        워커->>DB: 세션 저장 (30일 뒤 만료, 만료된 세션은 지움)
        워커-->>쇼핑몰: { token, user }
        쇼핑몰-->>손님: ?next= 주소(사이트 안 주소만)로 이동
        손님->>쇼핑몰: 내 계정
        쇼핑몰->>워커: GET /api/me/orders (Bearer 토큰, 없거나 만료면 401)
        워커-->>쇼핑몰: 내 주문
        손님->>쇼핑몰: 출고 전 주문 취소
        쇼핑몰->>워커: POST /api/me/orders/:id/cancel
        워커->>DB: 상태 변경, 재고 복구, 이력에 { cancelled, by: customer } 덧붙임
    end
    Note over 쇼핑몰,DB: 토큰과 데이터가 모두 브라우저 안에 있는 데모라 실제 보안은 아님
```

## 6. 어드민의 주문 상태 변경과 이력, 기간별 매출

```mermaid
sequenceDiagram
    actor 운영자
    participant 주문 as 어드민 주문 화면
    participant 대시보드 as 어드민 대시보드
    participant 워커 as Mock API
    participant DB as Mock DB

    운영자->>주문: 주문의 상태를 고름 (예: 출고 준비)
    주문->>워커: PATCH /api/orders/:id { status } (Bearer 어드민 토큰)
    alt 같은 상태를 다시 고름
        워커-->>주문: 그대로 (이력에 덧붙이지 않음)
    else 취소로 바꿈
        워커->>DB: 재고를 되돌리고 이력에 { cancelled, by: admin }
    else 취소한 주문을 되살림
        워커->>워커: 재고가 모자라면 409
        워커->>DB: 재고를 다시 빼고 이력에 { status, by: admin }
    else 그 밖의 상태
        워커->>DB: 상태를 바꾸고 이력에 { status, at, by: admin }
    end
    워커-->>주문: 바뀐 주문 (history 포함)
    운영자->>주문: 주문을 펼침
    주문-->>운영자: 상태 변경 이력을 오래된 것부터 (언제 · 상태 · 누가).<br/>이력을 남기기 전 주문은 그 사실을 안내

    운영자->>대시보드: 대시보드 열기
    대시보드->>워커: GET /api/orders
    워커-->>대시보드: 주문 목록
    대시보드->>대시보드: salesByPeriod: 취소를 빼고 한국 시간 날짜로 묶어<br/>일별(14일)·월별(6개월) 상품 매출을 계산
    대시보드->>대시보드: 차트 라이브러리를 따로 내려받아 막대 차트를 그림
    대시보드-->>운영자: 차트(그림 이름에 기간·합계) + 같은 값을 담은 표
```

## 7. 상품 사진: 폴더에서 화면까지

```mermaid
sequenceDiagram
    actor 유신
    participant 폴더 as sword-photos/<slug>/
    participant 스크립트 as pnpm photos<br/>(scripts/sync-photos.mjs)
    participant 목록 as photos.generated.ts<br/>(@snb/sword-art)
    participant 쇼핑몰 as 쇼핑몰 화면
    participant 어드민 as 어드민 화면

    유신->>폴더: 1.png, 2.png … (대표를 정하려면 cover.png)
    유신->>스크립트: pnpm photos (pnpm dev도 시작할 때 실행)
    스크립트->>폴더: 사진을 이름의 숫자 순서로 읽고 해시를 계산
    alt 원본 해시가 지난번과 같고 결과 파일이 있음
        스크립트->>스크립트: 변환을 건너뜀 (변환 도구를 불러오지 않음)
    else 새 사진이거나 내용이 바뀜
        스크립트->>쇼핑몰: public/photos/swords/<slug>/<n>.webp, <n>-sm.webp
        스크립트->>어드민: public/photos/swords/<slug>/<n>-sm.webp
    end
    스크립트->>목록: slug별 사진 수·크기·해시·대표 사진 순번을 씀<br/>(폴더에서 사라진 사진의 결과 파일은 지움)

    쇼핑몰->>목록: swordPhotos(sword) · swordCoverPhoto(sword)
    alt 폴더 사진이나 어드민에서 올린 사진이 있음
        쇼핑몰-->>유신: 상세 갤러리는 사진(폴더 사진 → 올린 사진 순),<br/>목록 카드·장바구니는 대표 사진
    else 사진이 없음
        쇼핑몰-->>유신: 지금까지처럼 부조 다섯 시점
    end
    어드민->>목록: swordCoverPhoto(sword, '/admin') · folderPhotos(slug, '/admin')
    어드민-->>유신: 상품 목록의 작은 그림, 상품 수정의 사진 칸에 폴더 사진
```

