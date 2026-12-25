# 디자인

## 참고

쇼핑몰은 1.13.0(2026-11-23)에 사용자가 고른 레퍼런스의 구도에 맞춰 겉모습을 새로 입혔습니다. 첫 화면은 검은 3D 무대(인트로)이고, 목록·머리글·바닥글은 흰 바탕의 의류 쇼핑몰 구도입니다. 콘텐츠·이미지·코드는 가져오지 않았습니다.

- 머리글: 가운데 글자 로고, 왼쪽 메뉴·찾기, 오른쪽 언어·찜·계정·장바구니(남색 개수 배지). 아래로 스크롤하면 숨고 올리면 다시 보이며, 인트로 위에서는 투명 바탕에 흰 글자입니다.
- 목록('검의 회랑'): 4열 격자(모바일 2열), 연한 회색 칸(`--wall-sunk`)에 부조(사진이 있는 도검은 바탕이 투명한 대표 사진), 아래에 대문자 이름과 오른쪽 가격. 마우스를 올리거나 초점을 받으면 칸에 따뜻한 빛(`--glow`)이 번집니다.
- 상세: 왼쪽 큰 부조와 썸네일(사진이 있는 도검은 사진과 사진 썸네일, 부조에만 얹는 스크롤 빛 연출은 없음), 오른쪽 제원·허가 안내·관세 계산 패널, 이야기 타임라인.
- 바닥글: 남색 바탕의 상점 소개와 칼날 표식, 관세 안내 띠, 세 칸 링크.

그 전(0.1.0~1.12.x)에는 [Half the Sky](https://halfthesky.app/)([CSS Design Awards](https://www.cssdesignawards.com/sites/half-the-sky/50250/))의 디자인 언어(석고색 바탕, 1px 선으로 나눈 정사각 칸, 명조)를 참고했습니다. 도검을 석고 부조처럼 그리는 방식과 칸에 번지는 빛은 그때의 것을 이어 씁니다.

### 글꼴

- 쇼핑몰: 한글은 웹 글꼴을 받지 않고 운영체제 산세리프(맥 Apple SD 산돌고딕 Neo, 윈도 맑은 고딕, 안드로이드 Noto Sans CJK)로 그립니다. 영문·숫자는 1.17.7부터 Spectral SC(라틴 400·500·700, `next/font/local`)입니다. 한글은 낱말 중간에서 줄을 바꾸지 않습니다(`word-break: keep-all`).
- 예전에 쓰던 명조(Spectral, KoPub바탕을 줄인 SnbBatang), Pirata One, 나눔손글씨 붓(`sword-brush.woff2`) 파일은 Storybook 미리보기와 다시 쓸 일을 위해 저장소에 남겨 두었지만 화면에서는 내려받지 않습니다(README '웹 폰트').
- 어드민: 영문·숫자 Lexend Deca, 한글 펴진고딕(KS X 1001 서브셋)입니다.
- 모든 글꼴은 저장소 파일이라 바깥 요청이 없습니다.

### 어드민 (1.12.0~)

[bencho.dev](https://bencho.dev/)의 겉모습을 참고했습니다(사용자 허락). 레퍼런스의 글·로고·그림은 가져오지 않았습니다.

- 값: 색·간격·모션은 레퍼런스에서 `getComputedStyle`과 CSS 변수로 읽은 값을 그대로 씁니다(글자 #17181a·#3c3b37·#5c5b56·#6f6e68·#85847e, 판 rgba(23,24,26,.06), 선 #17181a29).
- 구성: 맨 위 검은 안내 띠(보라 그라디언트 글자), 왼쪽 로고와 알약 모양 메뉴 링크(현재 화면만 진하게, 올리면 4% 바탕), 오른쪽 둥근 아이콘 링크(말풍선)와 검은 나뉜 알약, 반지름 28px의 옅은 판 카드, 머리띠 아래 양쪽에 옅게 퍼지는 점 무늬, 누르면 살짝 줄어드는 버튼.
- 위치: 색·둥글기는 Ant Design 테마(`apps/admin/src/shared/config/theme.ts`), 셸과 공통 손질은 `apps/admin/src/_app/layout/global.css`.
- 대비: 사용자 지시로 이 개편에서는 글자 대비를 맞추지 않고 레퍼런스 색을 그대로 쓰며(메뉴 링크 #17181a 58%는 흰 바탕 4.41:1), 어드민 E2E의 axe에서 `color-contrast` 규칙만 끕니다. 본문과 같은 색인 링크는 밑줄로 구분합니다.
- 글꼴: 레퍼런스와 같은 Lexend Deca(영문·숫자)와 펴진고딕(한글, KS X 1001 서브셋)을 저장소 파일로 씁니다(바깥 요청 없음).

## 팔레트

쇼핑몰 토큰은 `apps/shop/src/_app/styles/globals.css`의 `:root`에 있습니다.

| 토큰 | 값 | 쓰임 | 흰 바탕 대비 | 상품 칸(`#ebebeb`) 대비 |
|---|---|---|---|---|
| `--wall` | `#fff` | 바탕 | - | - |
| `--wall-raised` | `#f4f2ef` | 카드·떠 있는 판 | - | - |
| `--wall-sunk` | `#ebebeb` | 상품 칸 바탕 | - | - |
| `--line` | `#e3e3e3` | 나눔 선 | - | - |
| `--ink` | `#111` | 본문 | 18.9:1 | 15.8:1 |
| `--ink-muted` | `#5c5c5c` | 보조 글자 | 6.7:1 | 5.6:1 |
| `--accent`·`--navy` | `#112b46` | 강조, 바닥글·개수 배지의 남색 | 14.4:1 | 12.1:1 |
| `--danger` | `#a3140c` | 오류 | 7.9:1 | 6.6:1 |
| `--glow` | `#f2ebe2` | 칸에 번지는 빛 | - | - |

shadcn/ui 변수(`--primary` 등)는 이 토큰을 가리키고, 모서리는 각지게 둡니다(`--radius: 0rem`). 초점 표시는 `--ink` 2px 외곽선입니다.

## 부조 일러스트 (`packages/sword-art`)

도검마다 이미지 파일 대신 `SwordArt` 매개변수(칼날 길이·너비·휘어짐·칼끝, 홈·능선·하몬·상감, 코등이·손잡이 감기·끝장식 종류와 색, 술)를 두고 SVG로 그립니다.

1. **높이 층**: 같은 모양을 회색으로 그립니다. 밝을수록 높습니다(능선·끈은 밝게, 홈은 어둡게).
2. **조명 필터**: 밝기를 알파로 바꾸고(`feColorMatrix luminanceToAlpha`) 흐린 뒤, 왼쪽 위에서 비추는 `feDiffuseLighting`·`feSpecularLighting`으로 석고 질감을 냅니다. 아래로 그림자를 떨어뜨립니다.
3. **채색 층**: 손잡이 끈·코등이·보석 같은 색을 `mix-blend-mode: multiply`로 얹어 칠한 부조처럼 보이게 합니다.

목록에서는 `frame="catalog"`로 모든 칼을 같은 축척으로 그려 와키자시와 쌍수도의 길이 차이가 보이게 하고, 상세에서는 `frame="fit"`으로 꽉 차게 그립니다. 어드민 상품 수정 화면에서 값을 바꾸면 미리보기가 바로 다시 그려집니다.

### 쌍수도

무예도보통지의 쌍수도를 바탕으로, 칼날 밑동을 구리 덧쇠(`#b8734f`)로 감싸고 두툼한 황동 원판 코등이와 원통형 깃 뒤로 붉은 끈(`#b0231b`)을 나선으로 촘촘히 감은 긴 손잡이, 납작한 황동 끝마개를 달았습니다(`packages/mocks/src/seed.ts`의 `sw-001`).

## 로고

`BladeMark`: 가는 양날 칼날이 원을 위에서 아래로 꿰뚫고, 칼날 가운데 홈을 선으로 새겼습니다. 코등이는 끝이 둥근 곧은 가로대입니다. 글자 로고(`shared/ui/wordmark.tsx`)는 가늘고 넓게 띄운 `SWORD & BLADE` 아래 작은 `ARMOURY` 두 줄입니다.

## 화면

| 영어 상세 | 영어 모바일 |
|---|---|
| ![영어 화면의 쌍수도 상세(상품 사진), 영어 제원과 허가 안내](images/shop-en-detail.jpg) | <img src="images/shop-en-mobile.jpg" alt="모바일 영어 화면의 언어 전환, 검색, 도검 벽" width="240"> |

| 모바일 신화·전설 | 모바일 상세 |
|---|---|
| <img src="images/shop-mobile-legend.jpg" alt="모바일 2열 벽에 엑스칼리버, 뒤랑달, 그람, 하르페" width="240"> | <img src="images/shop-mobile-detail.jpg" alt="모바일에서 붉은 끈 손잡이의 쌍수도 상품 사진과 사진 썸네일 다섯 장, 이름" width="240"> |

## 3D 모델 출처

첫 화면 인트로의 3D 검은 기본으로 아래 작품을 그대로 씁니다(CC-BY-4.0, 파일 `apps/shop/public/models/excalibur-fgo/`, 원본 라이선스 `excalibur-fgo/LICENSE.txt`). 다른 모델은 `.glb`·`.gltf`를 `apps/shop/public/models/custom/`에 넣기만 하면 바뀝니다(코드 수정 없음, 사용법 [3d-models.md](3d-models.md)). 모델을 바꾸면 이 문구와 README 출처 표, 바닥글도 함께 바꿉니다.

> This work is based on "Excalibur - Fate/Grand Order" (https://sketchfab.com/3d-models/excalibur-fategrand-order-21b24182fdbd46dc9d44ff3d1d00d660) by Beto Alarcon (https://sketchfab.com/betabel) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)
