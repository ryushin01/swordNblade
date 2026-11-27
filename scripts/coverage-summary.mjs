/*
 * 커버리지 표: 패키지마다 vitest가 남긴 coverage/coverage-summary.json을 모아 표로 적습니다.
 * CI에서는 $GITHUB_STEP_SUMMARY(작업 요약)에, 로컬에서는 화면에 씁니다.
 * 로직 계층(앱의 shared/lib·*\/model·*\/api, 패키지 @snb/api)은 문장(statements) 80% 이상이어야 합니다(밑돌면 실패).
 */
import { appendFileSync, existsSync, readFileSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORKSPACES = [
  'apps/shop',
  'apps/admin',
  'packages/api',
  'packages/domain',
  'packages/mocks',
  'packages/sword-art',
];
const LOGIC_MIN = 80;
const METRICS = ['statements', 'branches', 'functions', 'lines'];

/** shared/lib 가운데 테스트 도우미(shared/lib/test)는 화면 코드가 아니므로 뺍니다. */
const isLib = (file) => file.includes('/src/shared/lib/') && !file.includes('/src/shared/lib/test/');

/** 로직 계층 묶음: 이름과, 그 묶음에 드는 파일인지 */
const LOGIC_GROUPS = [
  { name: '쇼핑몰 shared/lib', workspace: 'apps/shop', match: (file) => isLib(file) },
  { name: '쇼핑몰 */model', workspace: 'apps/shop', match: (file) => /\/src\/[^/]+\/[^/]+\/model\//.test(file) },
  { name: '쇼핑몰 */api', workspace: 'apps/shop', match: (file) => /\/src\/(?:[^/]+\/[^/]+|shared)\/api\//.test(file) },
  { name: '어드민 shared/lib', workspace: 'apps/admin', match: (file) => isLib(file) },
  { name: '어드민 */model', workspace: 'apps/admin', match: (file) => /\/src\/[^/]+\/[^/]+\/model\//.test(file) },
  {
    name: '어드민 */api',
    workspace: 'apps/admin',
    match: (file) => /\/src\/(?:[^/]+\/[^/]+|shared)\/api\//.test(file),
  },
  { name: '@snb/api', workspace: 'packages/api', match: () => true },
];

const pct = (covered, total) => (total === 0 ? 100 : (covered / total) * 100);
const fmt = (value) => `${value.toFixed(1)}%`;

function readSummary(workspace) {
  const file = path.join(ROOT, workspace, 'coverage/coverage-summary.json');
  if (!existsSync(file)) return null;
  return JSON.parse(readFileSync(file, 'utf8'));
}

/** 파일별 값을 더해 묶음의 비율을 냅니다. 테스트가 없는 파일(0%)도 계측 대상(include)이면 함께 셉니다. */
function sumGroup(summary, match) {
  const totals = Object.fromEntries(METRICS.map((metric) => [metric, { covered: 0, total: 0 }]));
  let files = 0;
  for (const [file, entry] of Object.entries(summary)) {
    if (file === 'total' || !match(file.split(path.sep).join('/'))) continue;
    files += 1;
    for (const metric of METRICS) {
      totals[metric].covered += entry[metric].covered;
      totals[metric].total += entry[metric].total;
    }
  }
  return { files, totals };
}

/** 표를 쓰고, 로직 계층이 모두 80% 이상이면 true를 돌려줍니다. */
export function writeCoverageSummary() {
  const lines = ['## 커버리지', '', '| 패키지 | 문장 | 분기 | 함수 | 줄 |', '|---|---:|---:|---:|---:|'];
  const summaries = new Map();
  for (const workspace of WORKSPACES) {
    const summary = readSummary(workspace);
    if (!summary) {
      lines.push(`| ${workspace} | (이번에 돌리지 않음) | | | |`);
      continue;
    }
    summaries.set(workspace, summary);
    const cells = METRICS.map((metric) => fmt(summary.total[metric].pct));
    lines.push(`| ${workspace} | ${cells.join(' | ')} |`);
  }

  let ok = true;
  lines.push('', `### 로직 계층 (문장 ${LOGIC_MIN}% 이상)`, '', '| 묶음 | 파일 | 문장 | 분기 | 함수 | 줄 | 판정 |');
  lines.push('|---|---:|---:|---:|---:|---:|---|');
  for (const group of LOGIC_GROUPS) {
    const summary = summaries.get(group.workspace);
    if (!summary) continue;
    const { files, totals } = sumGroup(summary, group.match);
    if (files === 0) continue;
    const values = METRICS.map((metric) => pct(totals[metric].covered, totals[metric].total));
    const pass = values[0] >= LOGIC_MIN;
    if (!pass) ok = false;
    lines.push(`| ${group.name} | ${files} | ${values.map(fmt).join(' | ')} | ${pass ? '통과' : '미달'} |`);
  }

  const markdown = `${lines.join('\n')}\n`;
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, markdown);
  console.log(`\n${markdown}`);
  if (!ok) console.error(`로직 계층 커버리지가 ${LOGIC_MIN}%보다 낮은 묶음이 있습니다. 테스트를 더해 주세요.`);
  return ok;
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)))
  process.exit(writeCoverageSummary() ? 0 : 1);
