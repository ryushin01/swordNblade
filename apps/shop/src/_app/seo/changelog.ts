// CHANGELOG의 한 버전(릴리스)을 요약한 모양입니다.
export interface ChangelogRelease {
  version: string;
  // YYYY-MM-DD 형식의 날짜입니다.
  date: string;
  // 첫 문단에서 뽑은 한 줄 요약입니다.
  summary: string;
  // 이 절에 "시드 버전 N"으로 적힌 N들입니다. 도검이 언제 들어왔는지 알아내는 데 씁니다.
  seedVersions: number[];
}

// 버전 제목 줄(`## 1.2.3 - 2026-01-02`)을 찾는 정규식입니다. 괄호 두 개가 버전과 날짜를 잡아냅니다.
const HEADING = /^## (\d+\.\d+\.\d+) - (\d{4}-\d{2}-\d{2})\s*$/;
// 요약의 최대 글자 수입니다.
const MAX_SUMMARY = 140;

/**
 * 마크다운 표기를 지워 보통 글로 만듭니다.
 */
function plain(text: string): string {
  return (
    text
      // [글자](주소) 링크는 글자만 남깁니다.
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      // 백틱·별표·밑줄(강조 표기)을 지웁니다.
      .replace(/[`*_]/g, '')
      // 연속된 공백·줄바꿈을 한 칸으로 줄입니다.
      .replace(/\s+/g, ' ')
      .trim()
  );
}

/**
 * 너무 긴 요약은 잘라 말줄임표(…)를 붙입니다.
 */
function clip(text: string): string {
  if (text.length <= MAX_SUMMARY) return text;
  return `${text.slice(0, MAX_SUMMARY - 1).trimEnd()}…`;
}

/**
 * 요약을 뽑습니다: 첫 문단의 첫 문장, 문단이 없으면 첫 목록 항목입니다.
 */
function summarize(lines: string[]): string {
  // 비어 있지 않고 목록 항목('- ')이 아닌 첫 줄이 첫 문단입니다.
  const paragraph = lines.find((line) => line.trim() !== '' && !line.trimStart().startsWith('- '));
  // 문단이 없으면 첫 목록 항목에서 '- '를 떼고 씁니다.
  const source = paragraph ?? lines.find((line) => line.trimStart().startsWith('- '))?.replace(/^\s*-\s*/, '') ?? '';
  const text = plain(source);
  // 문장이 끝나는 자리(마침표·느낌표·물음표 뒤 공백 또는 끝)를 찾습니다.
  const end = text.search(/[.!?。](\s|$)/);
  // 첫 문장까지만 쓰고, 길면 자릅니다.
  return clip(end === -1 ? text : text.slice(0, end + 1));
}

/**
 * CHANGELOG.md(최신 버전이 위)를 읽어 버전별 요약을 돌려줍니다.
 */
export function parseChangelog(markdown: string): ChangelogRelease[] {
  const releases: ChangelogRelease[] = [];
  // 지금 읽고 있는 버전 절입니다.
  let current: { version: string; date: string; lines: string[] } | undefined;
  // 지금까지 모은 절을 결과에 넣고 비웁니다.
  const flush = () => {
    if (!current) return;
    // 절 안의 모든 "시드 버전 N"을 찾습니다. matchAll은 맞는 곳을 모두 돌려줍니다.
    const seedVersions = [...current.lines.join('\n').matchAll(/시드 버전 ?(\d+)/g)].map((match) => Number(match[1]));
    releases.push({
      version: current.version,
      date: current.date,
      summary: summarize(current.lines),
      // Set으로 중복을 없앱니다.
      seedVersions: [...new Set(seedVersions)],
    });
    current = undefined;
  };
  // 한 줄씩 읽습니다.
  for (const line of markdown.split('\n')) {
    // '## '로 시작하면 새 절의 시작입니다. 앞 절을 마무리합니다.
    if (line.startsWith('## ')) {
      flush();
      // 형식이 맞는 제목만 새 절로 시작합니다(형식이 틀리면 그 절은 건너뜁니다).
      const match = HEADING.exec(line);
      if (match?.[1] && match[2]) current = { version: match[1], date: match[2], lines: [] };
      continue;
    }
    // 제목이 아닌 줄은 지금 절의 본문으로 모읍니다.
    current?.lines.push(line);
  }
  // 마지막 절을 마무리합니다.
  flush();
  return releases;
}
