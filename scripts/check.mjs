#!/usr/bin/env node
/*
 * pnpm check [단계…]: CI(.github/workflows/ci.yml)와 같은 검사를 같은 순서로 돌립니다. CI의 작업마다 이 스크립트의 단계 하나를 부릅니다.
 *
 *   quality    lint → lint:css(Stylelint) → format:check → typecheck → test:coverage → 커버리지 표·로직 계층 80% 확인
 *   storybook  모든 스토리를 Chromium에서 렌더링 + axe(위반 시 실패)
 *   build      두 앱 빌드(Storybook 포함, ADMIN_ORIGIN 기본 http://localhost:3102) → 번들 크기(size-limit)
 *   e2e-shop   쇼핑몰 E2E(빌드 뒤, E2E_SHARD=1/3처럼 나눠 돌릴 수 있음)
 *   e2e-admin  어드민 E2E(빌드 뒤)
 *   visual     시각 회귀(빌드 뒤, Linux에서만. macOS에서는 건너뜀 — docs/DEVELOPMENT.md '시각 회귀')
 *   lighthouse Lighthouse 기준(빌드 뒤, 결과는 파일로만: --upload.target=filesystem)
 *
 * 단계를 주지 않으면 모두 차례로 돌립니다. CHECK_AFFECTED=1이면 turbo의 --affected로 바뀐 패키지만 검사합니다(CI의 PR).
 */
// 다른 명령을 실행하고 끝날 때까지 기다리는 Node 함수입니다.
import { spawnSync } from 'node:child_process';
// 지금 운영체제 이름을 알려 주는 함수입니다('linux', 'darwin' 등).
import { platform } from 'node:os';

// 커버리지 표를 쓰고 기준 통과 여부를 돌려주는 함수입니다.
import { writeCoverageSummary } from './coverage-summary.mjs';

// 쓸 수 있는 단계 이름입니다. 단계를 주지 않으면 이 순서대로 모두 돌립니다.
const STAGES = ['quality', 'storybook', 'build', 'e2e-shop', 'e2e-admin', 'visual', 'lighthouse'];
// CI의 PR에서는 바뀐 패키지만 검사하도록 turbo에 --affected를 붙입니다.
const affected = process.env.CHECK_AFFECTED === '1' ? ['--affected'] : [];
// 쇼핑몰이 /admin을 넘길 주소입니다. E2E가 어드민을 3102 포트에 띄우므로 기본값을 거기에 맞춥니다.
const env = { ...process.env, ADMIN_ORIGIN: process.env.ADMIN_ORIGIN ?? 'http://localhost:3102' };

// 명령을 보여 주고 실행합니다. 실패하면 바로 같은 종료 코드로 끝내, 뒤 단계가 돌지 않게 합니다.
function run(command, args) {
  console.log(`\n$ ${[command, ...args].join(' ')}`);
  const result = spawnSync(command, args, { stdio: 'inherit', env });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

// CI가 쇼핑몰 E2E를 세 조각으로 나눠 돌릴 때 E2E_SHARD=1/3처럼 줍니다.
const shard = process.env.E2E_SHARD ? [`--shard=${process.env.E2E_SHARD}`] : [];

// 단계 이름 → 그 단계가 할 일입니다.
const steps = {
  quality: () => {
    run('pnpm', ['exec', 'turbo', 'run', 'lint', ...affected]);
    run('pnpm', ['lint:css']);
    run('pnpm', ['format:check']);
    run('pnpm', ['exec', 'turbo', 'run', 'typecheck', ...affected]);
    run('pnpm', ['exec', 'turbo', 'run', 'test:coverage', ...affected]);
    if (!writeCoverageSummary()) process.exit(1);
  },
  storybook: () => run('pnpm', ['exec', 'turbo', 'run', 'test:storybook', ...affected]),
  build: () => {
    run('pnpm', ['exec', 'turbo', 'run', 'build']);
    run('pnpm', ['--filter', '@snb/shop', 'size']);
  },
  'e2e-shop': () => run('pnpm', ['--filter', '@snb/shop', 'e2e', ...shard]),
  'e2e-admin': () => run('pnpm', ['--filter', '@snb/admin', 'e2e', ...shard]),
  visual: () => {
    if (platform() !== 'linux') {
      console.log('\n시각 회귀는 Linux(Playwright Docker 이미지)에서만 비교합니다. macOS에서는 건너뜁니다.');
      return;
    }
    run('pnpm', ['--filter', '@snb/shop', 'visual']);
  },
  lighthouse: () => run('pnpm', ['--filter', '@snb/shop', 'lhci', '--upload.target=filesystem']),
};

// 명령줄에서 받은 단계 이름입니다(앞의 두 값은 node와 스크립트 경로라 뺍니다).
const requested = process.argv.slice(2);
// 모르는 이름이 있으면 아무것도 돌리지 않고 알려 줍니다.
const unknown = requested.filter((stage) => !STAGES.includes(stage));
if (unknown.length) {
  console.error(`모르는 단계: ${unknown.join(', ')}. 쓸 수 있는 단계: ${STAGES.join(', ')}`);
  process.exit(1);
}
// 받은 단계를(없으면 전부) 차례로 돌립니다.
for (const stage of requested.length ? requested : STAGES) steps[stage]();
