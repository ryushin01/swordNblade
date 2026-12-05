# 보안 정책

Sword & Blade는 실제로 판매하지 않는 포트폴리오 쇼핑몰과 어드민입니다. 백엔드 없이 브라우저의 Mock API(MSW)와 가상 데이터로 동작하며, 서버에는 비밀값·DB·유료 API 키가 없습니다.

## 지원 버전

가장 최신 릴리스(`main`)만 보안 수정을 받습니다.

## 취약점 제보

**공개 이슈나 PR에 취약점 내용을 쓰지 마세요.** 저장소의 **Security 탭 → Report a vulnerability**로 비공개 제보해 주세요(GitHub 비공개 취약점 제보). 문제가 나타나는 주소, 재현 순서, 예상되는 영향을 적어 주면 확인이 빠릅니다.

## 보안 기준

- 응답 헤더(두 앱의 `next.config.ts`): `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: SAMEORIGIN`, `Content-Security-Policy`(`frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none'`), `Permissions-Policy`(카메라·마이크·위치·결제·USB 차단). Storybook이 같은 출처의 iframe으로 스토리를 그려 같은 출처의 프레임만 허용합니다. 쇼핑몰 헤더는 `/admin`을 뺍니다(어드민이 같은 헤더를 붙이므로). E2E가 운영에서도 확인합니다.
- Mock 인증은 실제 보안이 아닙니다. 회원 비밀번호는 Mock DB에 SHA-256 해시로만 두고, 어드민은 로그인 화면에 공개한 데모 계정과 데모 토큰을 씁니다. 토큰과 데이터가 모두 브라우저 안에 있습니다. 실제 서비스라면 서버에서 느린 해시(bcrypt·Argon2)와 HttpOnly 쿠키 세션으로 권한을 확인해야 합니다(`docs/development.md`의 "Mock API").
- 서버가 다시 계산하는 값: 주문 금액은 클라이언트가 보낸 값을 쓰지 않고 Mock 서버가 판매가(할인 적용)와 `estimateCustoms`로 다시 계산하며, 재고 부족(409)·입력 오류(422)도 서버에서 판단합니다. 이 보호를 약하게 만들지 않습니다.
- 주문 확인 보호: 주문번호(`SNB-날짜-순번`)만으로는 받는 분 정보를 열지 않습니다. 주문한 기기의 주문 키(`X-Order-Key`), 주문한 회원, 어드민만 열 수 있고, 비회원 조회는 주문번호와 이메일이 맞아야 하며 틀려도 무엇이 틀렸는지 밝히지 않습니다.
- 세션 만료: 회원 30일, 어드민 1일이 지나면 무효입니다. 로그인 뒤 돌아갈 주소(`?next=`)는 `/`로 시작하는 사이트 안 주소만 따릅니다.
- 업로드: 이미지만, 5MB 이하(`/api/images`).
- Sentry(`NEXT_PUBLIC_SENTRY_DSN`이 있을 때만): 오류 내용만 보내고 사용자 정보·쿠키·쿼리·브레드크럼은 모으지 않습니다.
- 비밀값: `NEXT_PUBLIC_*`에 비밀값을 넣지 않고 `.env`를 커밋하지 않습니다. 배포(Cloudflare Pages 정적 파일)에 쓰는 환경 변수·비밀값은 없습니다(빌드할 때 `NEXT_TELEMETRY_DISABLED=1`뿐).
- 외부 요청 없음: 글꼴·자료가 모두 저장소 파일이며 CDN·Google Fonts 같은 바깥 요청을 새로 넣지 않습니다(`apps/*/e2e/offline.spec.ts`가 확인).
- 의존성: Dependabot(`.github/dependabot.yml`)이 같은 메이저 안의 패치·마이너만 제안합니다. Dependabot PR은 그대로 병합하지 않고 같은 변경을 다시 만들어 병합합니다. SSGOI 패치(`patches/@ssgoi__core@7.5.0.patch`)는 올릴 때 업스트림이 고쳤는지 확인합니다.
