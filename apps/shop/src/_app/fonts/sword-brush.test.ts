// @vitest-environment node
// 이 파일은 파일을 직접 읽어야 해서 브라우저 흉내(jsdom)가 아닌 Node 환경에서 돕니다(첫 줄의 지시문).
import { readFileSync, writeFileSync } from 'node:fs';
// 경로를 이어 붙이는 함수입니다.
import { join } from 'node:path';

// 모든 도검 이름을 가져옵니다.
import { SEED_SWORDS } from '@snb/mocks';

/**
 * 칼 이름에만 쓰는 붓글씨 글꼴(sword-brush.woff2)은 이름에 쓰인 한글만 담습니다(파일 크기를 줄이려고).
 * 이름이 바뀌어 새 글자가 생기면 이 테스트가 실패합니다. 다시 만드는 방법:
 *   UPDATE_SWORD_BRUSH=1 pnpm --filter @snb/shop exec vitest run --project unit sword-brush
 *   pnpm --filter @snb/shop subset:sword-brush
 * 글꼴에 담긴 글자 목록을 적어 둔 파일의 경로입니다.
 */
const CHARS_FILE = join(process.cwd(), 'src/_app/fonts/sword-brush.chars.txt');

/**
 * 이름들에서 한글만 뽑아 중복 없이 정렬한 문자열로 만듭니다.
 */
function hangulOf(names: readonly string[]): string {
  // Set은 같은 글자를 한 번만 담습니다.
  const chars = new Set<string>();
  // 이름마다, 글자마다 돌며 한글(가~힣)만 모읍니다.
  for (const name of names) for (const ch of name) if (/[가-힣]/.test(ch)) chars.add(ch);
  return [...chars].sort().join('');
}

test('붓글씨 글꼴에 모든 칼 이름의 한글이 들어 있습니다', () => {
  // 지금 시드의 모든 이름에 쓰인 한글입니다.
  const expected = hangulOf(SEED_SWORDS.map((sword) => sword.name));
  // 환경 변수를 주고 돌리면 글자 목록 파일을 새로 씁니다.
  if (process.env.UPDATE_SWORD_BRUSH) writeFileSync(CHARS_FILE, `${expected}\n`);
  // 글꼴에 담긴 글자입니다.
  const covered = new Set(readFileSync(CHARS_FILE, 'utf8').trim());
  // 필요한데 글꼴에 없는 글자를 찾습니다.
  const missing = [...expected].filter((ch) => !covered.has(ch));
  // 빠진 글자가 없어야 합니다. 실패하면 빠진 글자가 그대로 보입니다.
  expect(missing.join('')).toBe('');
});
