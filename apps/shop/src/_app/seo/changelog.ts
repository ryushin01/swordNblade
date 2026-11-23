export interface ChangelogRelease {
  version: string;
  /** YYYY-MM-DD */
  date: string;
  summary: string;
  /** 이 절에 "시드 버전 N"으로 적힌 N */
  seedVersions: number[];
}

const HEADING = /^## (\d+\.\d+\.\d+) - (\d{4}-\d{2}-\d{2})\s*$/;
const MAX_SUMMARY = 140;

function plain(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[`*_]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function clip(text: string): string {
  if (text.length <= MAX_SUMMARY) return text;
  return `${text.slice(0, MAX_SUMMARY - 1).trimEnd()}…`;
}

/** 첫 문단의 첫 문장, 문단이 없으면 첫 목록 항목 */
function summarize(lines: string[]): string {
  const paragraph = lines.find((line) => line.trim() !== '' && !line.trimStart().startsWith('- '));
  const source = paragraph ?? lines.find((line) => line.trimStart().startsWith('- '))?.replace(/^\s*-\s*/, '') ?? '';
  const text = plain(source);
  const end = text.search(/[.!?。](\s|$)/);
  return clip(end === -1 ? text : text.slice(0, end + 1));
}

/** CHANGELOG.md(최신 버전이 위)를 읽어 버전별 요약을 돌려줍니다. */
export function parseChangelog(markdown: string): ChangelogRelease[] {
  const releases: ChangelogRelease[] = [];
  let current: { version: string; date: string; lines: string[] } | undefined;
  const flush = () => {
    if (!current) return;
    const seedVersions = [...current.lines.join('\n').matchAll(/시드 버전 ?(\d+)/g)].map((match) => Number(match[1]));
    releases.push({
      version: current.version,
      date: current.date,
      summary: summarize(current.lines),
      seedVersions: [...new Set(seedVersions)],
    });
    current = undefined;
  };
  for (const line of markdown.split('\n')) {
    if (line.startsWith('## ')) {
      flush();
      const match = HEADING.exec(line);
      if (match?.[1] && match[2]) current = { version: match[1], date: match[2], lines: [] };
      continue;
    }
    current?.lines.push(line);
  }
  flush();
  return releases;
}
