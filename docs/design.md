# 디자인

## 참고

쇼핑몰은 [Half the Sky](https://halfthesky.app/)([CSS Design Awards](https://www.cssdesignawards.com/sites/half-the-sky/50250/))의 디자인 언어를 참고했습니다. 콘텐츠·이미지·코드는 가져오지 않았습니다.

- 석고색 바탕에 1px 선으로 나눈 정사각 칸
- 마우스를 올리거나 초점을 받으면 칸에 번지는 따뜻한 빛
- 상세: 왼쪽 큰 부조, 오른쪽 패널, 양옆에 선과 점을 둔 테라코타색 작은 제목, 타임라인
- 영문 스몰 캡스(지금은 Spectral, 영어 화면의 큰 제목은 Pirata One)

한글은 KoPub바탕(Google Fonts의 SIL OFL판, 줄인 파일 이름 SnbBatang)을 씁니다. 화면에 쓰는 글자만 담은 파일(약 118 KB)을 첫 화면과 함께 받고, 도검 설명·이야기에만 쓰인 글자(상세 글자 파일, 약 55 KB)는 도검 상세에서만, 나머지 글자는 글자 묶음별 조각으로 필요할 때만 받습니다. 받기 전에는 운영체제 명조(맥 AppleMyungjo, 안드로이드 Noto Serif CJK, 윈도 바탕)로 보입니다. 예전에 한글 웹 글꼴 조각을 그대로 받을 때는 모바일 첫 화면이 4~5초 늦었습니다([개발 가이드](development.md#성능-lighthouse-모바일)). 한글은 낱말 중간에서 줄을 바꾸지 않습니다(`word-break: keep-all`).

칼 이름의 한글만은 나눔손글씨 붓(Nanum Brush Script)으로 씁니다. 이름에 쓰인 247자만 남긴 66KB 파일(`apps/shop/src/_app/fonts/sword-brush.woff2`)이라 첫 화면을 늦추지 않습니다. 붓글씨가 작아 보여 `size-adjust: 125%`로 키우고, 파일에 없는 글자는 명조로 이어집니다. 이름이 바뀌면 `sword-brush.test.ts`가 실패하며, 테스트 맨 위의 방법으로 글자 목록과 파일을 다시 만듭니다.

참고 사이트의 보조 글자(약 2.6:1)는 명도 대비 기준에 못 미쳐 진하게 바꿨습니다.

어드민(1.12.0~)은 [bencho.dev](https://bencho.dev/)의 겉모습을 참고했습니다(사용자 허락). 색·간격·모션은 레퍼런스에서 `getComputedStyle`과 CSS 변수로 읽은 값을 그대로 씁니다(글자 #17181a·#3c3b37·#5c5b56·#6f6e68·#85847e, 판 rgba(23,24,26,.06), 선 #17181a29). 맨 위 검은 안내 띠(보라 그라디언트 글자), 왼쪽 로고와 알약 모양 메뉴 링크(현재 화면만 진하게, 올리면 4% 바탕), 오른쪽 둥근 아이콘 링크(말풍선)와 검은 나뉜 알약, 반지름 28px의 옅은 판 카드, 머리띠 아래 양쪽에 옅게 퍼지는 점 무늬, 누르면 살짝 줄어드는 버튼으로 구성합니다. 색·둥글기는 Ant Design 테마(`apps/admin/src/shared/config/theme.ts`)에, 셸과 공통 손질은 `apps/admin/src/_app/layout/global.css`에 있습니다. 사용자 지시로 이 개편에서는 글자 대비를 맞추지 않고 레퍼런스 색을 그대로 쓰며(메뉴 링크 #17181a 58%는 흰 바탕 4.41:1), 어드민 E2E의 axe에서 `color-contrast` 규칙만 끕니다. 본문과 같은 색인 링크는 밑줄로 구분합니다. 레퍼런스의 글·로고·그림은 가져오지 않았고 글꼴은 레퍼런스와 같은 Inter(본문)·Plus Jakarta Sans(제목)를 저장소 파일로 씁니다(라틴 글자만, 한글은 기기 글꼴, 바깥 요청 없음).

## 팔레트

| 토큰 | 값 | 쓰임 | 바탕(#dddcd7) 대비 |
|---|---|---|---|
| `--wall` | `#dddcd7` | 바탕 | - |
| `--ink` | `#2f2e2a` | 본문 | 9.9:1 |
| `--ink-muted` | `#57554e` | 보조 글자 | 5.43:1 |
| `--accent` | `#7a4a35` | 작은 제목, 강조 | 5.35:1 |
| `--danger` | `#8f1d16` | 오류 | 6.49:1 |
| `--glow` | `#f4f0e6` | 칸의 빛 | - |

shadcn/ui 변수(`--primary` 등)는 이 토큰을 가리킵니다.

## 부조 일러스트 (`packages/sword-art`)

도검마다 이미지 파일 대신 `SwordArt` 매개변수(칼날 길이·너비·휘어짐·칼끝, 홈·능선·하몬·상감, 코등이·손잡이 감기·끝장식 종류와 색, 술)를 두고 SVG로 그립니다.

1. **높이 층**: 같은 모양을 회색으로 그립니다. 밝을수록 높습니다(능선·끈은 밝게, 홈은 어둡게).
2. **조명 필터**: 밝기를 알파로 바꾸고(`feColorMatrix luminanceToAlpha`) 흐린 뒤, 왼쪽 위에서 비추는 `feDiffuseLighting`·`feSpecularLighting`으로 석고 질감을 냅니다. 아래로 그림자를 떨어뜨립니다.
3. **채색 층**: 손잡이 끈·코등이·보석 같은 색을 `mix-blend-mode: multiply`로 얹어 칠한 부조처럼 보이게 합니다.

목록에서는 `frame="catalog"`로 모든 칼을 같은 축척으로 그려 와키자시와 쌍수도의 길이 차이가 보이게 하고, 상세에서는 `frame="fit"`으로 꽉 차게 그립니다. 어드민 상품 수정 화면에서 값을 바꾸면 미리보기가 바로 다시 그려집니다.

### 쌍수도

검은 옻칠 바탕에 붉은 견사 끈(`#a3241c`)을 마름모로 엇갈려 감고, 황동 코등이·칼집 고리·끝장식, 붉은 술을 달았습니다.

## 로고

`BladeMark`: 가는 양날 칼날이 원을 위에서 아래로 꿰뚫고, 칼날 가운데 홈을 선으로 새겼습니다. 코등이는 끝이 둥근 곧은 가로대입니다. 글자는 `SWORD & BLADE` 스몰 캡스이고 `&`만 테라코타색입니다.

## 화면

| 영어 상세 | 영어 모바일 |
|---|---|
| ![영어 화면의 쌍수도 상세, 영어 제원과 허가 안내](images/shop-en-detail.jpg) | <img src="images/shop-en-mobile.jpg" alt="모바일 영어 화면의 언어 전환, 검색, 도검 벽" width="240"> |

| 모바일 신화·전설 | 모바일 상세 |
|---|---|
| <img src="images/shop-mobile-legend.jpg" alt="모바일 2열 벽에 엑스칼리버, 뒤랑달, 그람, 하르페" width="240"> | <img src="images/shop-mobile-detail.jpg" alt="모바일에서 붉은 끈 손잡이의 쌍수도 부조와 이름" width="240"> |

## 3D 모델 출처

첫 화면 인트로의 3D 검은 아래 작품을 그대로 씁니다(CC-BY-4.0). 모델은 `apps/shop/src/_pages/home/model/sword-model.ts` 한 곳에서 정하고, 파일은 `apps/shop/public/models/`에 둡니다(원본 라이선스 `excalibur-fgo/LICENSE.txt`). 모델을 바꾸면 이 문구와 README 출처 표, 바닥글도 함께 바꿉니다.

> This work is based on "Excalibur - Fate/Grand Order" (https://sketchfab.com/3d-models/excalibur-fategrand-order-21b24182fdbd46dc9d44ff3d1d00d660) by Beto Alarcon (https://sketchfab.com/betabel) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)
