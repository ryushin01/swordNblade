## 요약

<!-- 무엇을 왜 바꿨는지 1~3줄 -->

## 변경 내용

-

## 화면 변경 (UI를 바꿨을 때)

<!-- 전후 스크린샷. 의도한 변경이면 `pnpm visual:docker --update`로 기준 이미지를 다시 만들어 함께 커밋 -->

## 확인

- [ ] `pnpm check` 통과(quality·storybook·build·e2e-shop·e2e-admin·visual·lighthouse). CI가 같은 단계를 돌립니다
- [ ] 버그 수정이면 고치기 전에 실패하는 테스트를 함께 넣었습니다
- [ ] 버전을 올렸다면 두 앱의 `package.json`(`apps/shop`, `apps/admin`), `CHANGELOG.md`, README 버전 배지를 맞췄습니다
- [ ] 도검을 더했다면 시드 버전·`ADDED_IN`·공유 이미지(`apps/shop/public/og/swords/<slug>.jpg`)·CHANGELOG의 "시드 버전 N"을 맞췄습니다
- [ ] 화면 코드가 `@snb/mocks` 묶음을 값으로 불러오지 않습니다(번들 크기 540 kB)
- [ ] 새 화면은 오프라인 E2E에도 넣었고, 바깥 요청을 새로 더하지 않았습니다
- [ ] 접근성: 네이티브 요소 우선, 키보드 조작·초점 표시, 조작 크기 24px 이상
