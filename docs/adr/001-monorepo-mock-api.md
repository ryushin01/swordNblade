# ADR-001: pnpm 워크스페이스 + Turborepo와 브라우저 Mock API

- **상태:** 승인됨
- **작성일:** 2026-12-05 (0.1.0, 2026-11-07의 초기 결정을 기록)

## 배경

쇼핑몰과 어드민 두 화면 축을 가진 포트폴리오입니다. 실제로 판매하지 않고 백엔드 없이 공개 데모로 볼 수 있어야 하며, 오프라인에서도 모든 화면이 떠야 합니다. 두 앱이 계약·도메인 로직·시드 데이터를 공유합니다.

## 검토한 대안

1. 앱 하나에 쇼핑몰과 어드민 합치기
2. 별도 백엔드 서버(Express 등)와 DB
3. pnpm 워크스페이스 + Turborepo 모노레포, 브라우저 Mock API(MSW)와 가상 데이터

## 결정

`apps/shop`(쇼핑몰)·`apps/admin`(어드민)과 `packages/api`(zod 스키마 + Zodios 계약, axios 클라이언트), `packages/domain`(타입, 관세 계산 `estimateCustoms`), `packages/mocks`(시드, Mock DB, MSW 핸들러), `packages/sword-art`(도검 부조 SVG)로 나눕니다. 패키지는 빌드하지 않고 TS 소스를 그대로 내보내며 앱이 `transpilePackages`로 읽습니다. API는 브라우저의 MSW 서비스 워커(워커를 쓸 수 없으면 `InPageFetch`)가 가상 데이터(localStorage `snb-db-v1`)로 응답합니다. 쇼핑몰과 어드민은 Next.js multi-zones로 한 주소(`/admin`)에서 엽니다. 구조는 두 앱 모두 FSD v2.1입니다(`docs/DEVELOPMENT.md`).

## 결과

- 장점: 서버·비밀값이 없어 공개 데모가 안전하고 오프라인에서 동작하며, 계약(zod)으로 요청·응답을 검사해 화면과 Mock 서버가 어긋나지 않습니다. Turborepo의 `--affected`로 바뀐 패키지만 검사합니다.
- 제약: 인증·권한은 브라우저 안에만 있어 실제 보안이 아닙니다(`SECURITY.md`). 도검 목록 전체가 번들에 들어가지 않도록 화면 코드는 `@snb/mocks`를 값으로 불러오지 않고, 시드는 정적 라우트(`/mock-seed.json`)가 빌드할 때 만듭니다.
- 쇼핑몰↔어드민 이동은 다른 앱이므로 `next/link`가 아닌 `<a>`를 씁니다.
