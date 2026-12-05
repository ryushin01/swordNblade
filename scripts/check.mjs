#!/usr/bin/env node
/*
 * pnpm check [단계…]: CI(.github/workflows/ci.yml)와 같은 검사를 같은 순서로 돌립니다. CI의 작업마다 이 스크립트의 단계 하나를 부릅니다.
 *
 *   quality    lint → lint:css(Stylelint) → format:check → typecheck → test:coverage → 커버리지 표·로직 계층 80% 확인
 *   storybook  모든 스토리를 Chromium에서 렌더링 + axe(위반 시 실패)
 *   build      두 앱 빌드(Storybook 포함, ADMIN_ORIGIN 기본 http://localhost:3102) → 번들 크기(size-limit)
 *   e2e-shop   쇼핑몰 E2E(빌드 뒤, E2E_SHARD=1/3처럼 나눠 돌릴 수 있음)
 *   e2e-admin  어드민 E2E(빌드 뒤)
 *   visual     시각 회귀(빌드 뒤, Linux에서만. macOS에서는 건너뜀 — docs/development.md '시각 회귀')
 *   lighthouse Lighthouse 기준(빌드 뒤, 결과는 파일로만: --upload.target=filesystem)
 *
 * 단계를 주지 않으면 모두 차례로 돌립니다. CHECK_AFFECTED=1이면 turbo의 --affected로 바뀐 패키지만 검사합니다(CI의 PR).
 */
import { spawnSync } from 'node:child_process';
import { platform } from 'node:os';

import { writeCoverageSummary } from './coverage-summary.mjs';

const STAGES = ['quality', 'storybook', 'build', 'e2e-shop', 'e2e-admin', 'visual', 'lighthouse'];
const affected = process.env.CHECK_AFFECTED === '1' ? ['--affected'] : [];
const env = { ...process.env, ADMIN_ORIGIN: process.env.ADMIN_ORIGIN ?? 'http://localhost:3102' };

function run(command, args) {
  console.log(`\n$ ${[command, ...args].join(' ')}`);
  const result = spawnSync(command, args, { stdio: 'inherit', env });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

const shard = process.env.E2E_SHARD ? [`--shard=${process.env.E2E_SHARD}`] : [];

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

const requested = process.argv.slice(2);
const unknown = requested.filter((stage) => !STAGES.includes(stage));
if (unknown.length) {
  console.error(`모르는 단계: ${unknown.join(', ')}. 쓸 수 있는 단계: ${STAGES.join(', ')}`);
  process.exit(1);
}
for (const stage of requested.length ? requested : STAGES) steps[stage]();
