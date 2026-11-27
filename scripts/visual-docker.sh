#!/usr/bin/env bash
# 시각 회귀를 CI와 같은 Linux 이미지(Playwright 공식 Docker 이미지, amd64)에서 돌립니다. macOS에서는 colima로 Docker를 켭니다.
#   bash scripts/visual-docker.sh           비교만
#   bash scripts/visual-docker.sh --update  기준 이미지(apps/shop/e2e/__screenshots__)를 새로 만듦
# 저장소 파일(git ls-files)만 컨테이너로 옮겨 그 안에서 설치·빌드하므로 macOS의 node_modules와 섞이지 않습니다.
# Apple Silicon에서는 amd64를 흉내 내느라 느립니다. 기준 이미지는 CI(workflow_dispatch, update-snapshots)로 만들어도 됩니다.
set -euo pipefail

ROOT=$(git rev-parse --show-toplevel)
VERSION=$(node -p "require('$ROOT/apps/shop/node_modules/@playwright/test/package.json').version")
IMAGE="mcr.microsoft.com/playwright:v${VERSION}-noble"
SCRIPT=visual
[ "${1:-}" = "--update" ] && SCRIPT=visual:update
OUT="$ROOT/apps/shop/e2e/__screenshots__"
mkdir -p "$OUT"

cd "$ROOT"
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
