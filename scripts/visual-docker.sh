#!/usr/bin/env bash
# 시각 회귀를 CI와 같은 Linux 이미지(Playwright 공식 Docker 이미지, amd64)에서 돌립니다. macOS에서는 colima로 Docker를 켭니다.
#   bash scripts/visual-docker.sh           비교만
#   bash scripts/visual-docker.sh --update  기준 이미지(apps/shop/e2e/__screenshots__)를 새로 만듦
# 저장소 파일(git ls-files)만 컨테이너로 옮겨 그 안에서 설치·빌드하므로 macOS의 node_modules와 섞이지 않습니다.
# Apple Silicon에서는 amd64를 흉내 내느라 느립니다. 기준 이미지는 CI(workflow_dispatch, update-snapshots)로 만들어도 됩니다.
# 오류가 나면 바로 멈추고(-e), 없는 변수를 쓰면 오류로 보고(-u), 파이프 중간의 실패도 놓치지 않습니다(pipefail).
set -euo pipefail

# 저장소 루트와, 설치된 Playwright 버전에 맞는 Docker 이미지 이름입니다(브라우저 버전이 CI와 같아야 그림이 같습니다).
ROOT=$(git rev-parse --show-toplevel)
VERSION=$(node -p "require('$ROOT/apps/shop/node_modules/@playwright/test/package.json').version")
IMAGE="mcr.microsoft.com/playwright:v${VERSION}-noble"
# --update를 주면 비교 대신 기준 이미지를 새로 만드는 스크립트를 돌립니다.
SCRIPT=visual
[ "${1:-}" = "--update" ] && SCRIPT=visual:update
# 컨테이너가 만든 기준 이미지를 받아 올 폴더입니다.
OUT="$ROOT/apps/shop/e2e/__screenshots__"
mkdir -p "$OUT"

cd "$ROOT"
# 저장소 파일만 tar로 묶어 컨테이너의 표준 입력으로 보내고, 컨테이너 안에서 풀어 설치·빌드·시각 회귀를 차례로 돌립니다.
# 검사가 실패해도 결과 이미지를 꺼내 온 뒤에 실패 코드로 끝냅니다(status).
git ls-files -z | tar --null -T - -cf - | docker run --rm -i --platform linux/amd64 --ipc=host \
  -e CI=1 -e ADMIN_ORIGIN=http://localhost:3102 -e NEXT_TELEMETRY_DISABLED=1 -v "$OUT":/out "$IMAGE" bash -c "
    set -e
    mkdir -p /work && tar -xf - -C /work && cd /work
    npm install -g pnpm@\$(node -p \"require('./package.json').packageManager.split('@')[1]\") >/dev/null
    pnpm install --frozen-lockfile
    pnpm build
    status=0
    pnpm --filter @snb/shop $SCRIPT || status=\$?
    cp -a apps/shop/e2e/__screenshots__/. /out/ 2>/dev/null || true
    exit \$status
  "
