# 3D 모델 교체 (glTF)

첫 화면 인트로의 3D 검은 코드를 고치지 않고 바꿀 수 있습니다. glTF 모델 파일을 정해진 폴더에 넣기만 하면 개발 서버와 빌드가 알아서 찾아 씁니다(목록에 따로 등록하지 않음).

## 1. 넣을 곳과 파일 이름

- 폴더: `apps/shop/public/models/custom/`
- 형식: `.glb`(그림까지 한 파일) 또는 `.gltf`(+ `.bin`·그림 파일). 확장자는 대소문자를 가리지 않습니다.
- 파일 이름은 자유입니다(빈칸·한글도 됨). 두 가지 방식으로 넣을 수 있습니다.

```
apps/shop/public/models/custom/
├── my-sword.glb                 ← .glb 한 파일을 바로 넣기
└── katana/                      ← 또는 받은 압축을 푼 폴더째 넣기(한 단계 아래까지 찾음)
    ├── scene.gltf
    ├── scene.bin
    ├── textures/…               ← .gltf 안에 적힌 상대 경로 그대로 둠
    └── license.txt
```

- 모델은 **하나만** 둡니다. 여러 개면 경로 이름순으로 첫 파일을 씁니다(`a/…` < `b.glb`).
- 이름이 `.`이나 `_`로 시작하는 파일·폴더는 건너뜁니다(`.DS_Store`, `__MACOSX`). 잠깐 빼 두려면 폴더 이름을 `_off`처럼 바꾸면 됩니다.
- 폴더를 비우면(또는 `.gitkeep`만 남기면) 기본 모델(`public/models/excalibur-fgo/`)로 돌아갑니다.

## 2. 대체 동작

교체 모델 → 기본 모델(Excalibur - Fate/Grand Order) → 코드로 만든 검(`lib/procedural-sword.ts`) 순서로 시도합니다. 파일을 받지 못하거나 읽지 못하면 브라우저 콘솔에 경고 한 줄(`3D 모델 파일(…)을 읽지 못해 다른 모델을 보여 줍니다.`)을 남기고 다음 순서로 넘어가므로 인트로가 깨지지 않습니다. 그림만 못 받으면 재질 색으로 그립니다. 모델은 같은 사이트의 파일이라 인터넷이 끊겨도 동작합니다.

## 3. 적용 절차

1. 파일을 `apps/shop/public/models/custom/`에 넣습니다.
2. 개발 중(`pnpm dev`)이면 첫 화면을 새로고침하면 바로 바뀝니다(재시작 필요 없음). 인트로는 이번 세션에 입장하기 전에만 보이므로, 이미 입장했다면 쿠키를 지우거나 시크릿 창으로 엽니다.
3. 배포는 정적 내보내기라 **빌드할 때** 폴더를 읽습니다. 모델 파일을 커밋해 PR로 병합하면 `deploy.yml`이 다시 빌드해 반영합니다. 손 배포(`pnpm deploy:cf`)도 다시 빌드하므로 그대로 됩니다. `.gltf`는 JSON이지만 받은 그대로 두도록 Prettier 검사에서 뺐으므로(`.prettierignore`의 `apps/shop/public/models/**/*.gltf`) 서식을 맞추지 않아도 CI가 통과합니다.
4. 출처 표기를 바꿉니다(아래 6절).

어디서 찾는지는 `apps/shop/src/_pages/home/model/custom-model.ts`(`findCustomSwordModel`), 불러오는 순서는 `model/sword-model.ts`(`loadSwordModel`)에 있습니다. 첫 화면 서버 컴포넌트(`home-page.tsx`)가 폴더를 읽어 모델 주소를 인트로에 넘깁니다.

## 4. 크기·방향·위치

맞추지 않아도 됩니다. 무대가 자동으로 맞춥니다(`lib/mesh.ts`).

- **방향:** 가장 긴 축을 칼 길이로 보고 세로로 세운 뒤, 가장 넓게 뻗은 곳(날밑)에서 먼 쪽 끝(칼끝)이 위로 가게 돌립니다(`alignSwordUp`). 날밑이 없거나 날밑이 칼 한가운데쯤에 있는 모델은 거꾸로 설 수 있으니, 그럴 때는 Blender 등에서 칼끝이 +Y(위)를 향하게 돌려 내보냅니다.
- **크기·위치:** 세로 길이를 무대 크기(`SWORD_MODEL_HEIGHT` = 1.7)에 맞추고 가운데를 원점에 둡니다(`fitMesh`). 원본 단위(m·cm)는 상관없습니다.
- **장면 구성:** 노드의 위치·회전·크기를 반영하고, 반투명(BLEND) 재질의 메시는 그리지 않습니다(빛무리 같은 효과). 바닥·받침대 같은 다른 물체가 함께 들어 있으면 그것까지 검으로 보고 크기를 맞추므로 지우고 내보냅니다.

## 5. 용량·압축

- 권장: 파일 합계 **5 MB 이하**, 그림은 **1024px 이하** JPEG·PNG. 기본 모델은 약 300 KB입니다. 첫 화면은 모델을 화면이 뜬 뒤에 받으므로 페이지 JS 예산(540 kB)에는 들어가지 않지만, 크면 인트로의 진행률이 오래 걸립니다.
- 그림 줄이기: [glTF Transform](https://gltf-transform.dev/cli) CLI로 `npx @gltf-transform/cli resize in.glb out.glb --width 1024 --height 1024`.
- **쓰면 안 되는 압축:** Draco(`KHR_draco_mesh_compression`), Meshopt(`EXT_meshopt_compression`), KTX2/Basis(`KHR_texture_basisu`). 이 읽개는 이런 확장을 풀지 못해 기본 모델로 돌아갑니다. 위 CLI의 `optimize`는 기본으로 압축을 켜므로 쓰지 않습니다.

## 6. 출처·라이선스 기록

- 원본 라이선스 파일은 모델과 같은 폴더에 둡니다(예: `custom/katana/license.txt`).
- README의 '출처' 표, `docs/design.md`의 '3D 모델 출처', 쇼핑몰 바닥글(`apps/shop/src/widgets/site-footer/ui/site-footer.tsx`, 테스트 `site-footer.test.tsx`)의 표기를 새 모델로 바꿉니다. 바닥글은 자동으로 바뀌지 않습니다.
- CC-BY 등 출처 표기가 필요한 모델만 씁니다. 상업 사용 금지(NC) 모델은 포트폴리오 공개 사이트에 쓰기 전에 조건을 확인합니다.

## 7. 지원 범위와 안 되는 것

- 읽는 것: 삼각형 메시(위치, 있으면 법선, 인덱스), 노드 변환, `pbrMetallicRoughness`(색·금속성·거칠기 값과 바탕색·금속성/거칠기 그림), `KHR_materials_pbrSpecularGlossiness`의 반사색·광택, 텍스처 좌표(`TEXCOORD_0`).
- 안 되는 것: 법선 맵·발광·투명도 그림, 애니메이션·스킨, 위 압축 확장. 그림은 PBR이 있는 **첫 재질**의 것을 모델 전체에 씁니다(재질마다 다른 그림을 쓰는 모델은 그림이 어긋날 수 있음).
- 인트로의 검만 바뀝니다. 도검 목록·상세의 부조 그림은 코드(SVG)로 그려 이 폴더와 상관없습니다.
