// 연표의 시기 구간입니다. until은 "이 해보다 이르면 이 구간"이라는 끝 연도입니다(기원전은 음수).
export const PERIODS = [
  { key: 'bc2000', until: -1000 },
  { key: 'bc1000', until: 0 },
  { key: 'ad1', until: 500 },
  { key: 'ad500', until: 1000 },
  { key: 'ad1000', until: 1300 },
  { key: 'ad1300', until: 1500 },
  { key: 'ad1500', until: 1700 },
  { key: 'ad1700', until: 1900 },
  // 마지막 구간은 끝이 없으므로 Infinity(무한대)를 씁니다.
  { key: 'ad1900', until: Infinity },
] as const;

// 시기 이름의 타입입니다. 위 배열의 key들에 'unknown'(미상)을 더한 것입니다. 배열에서 타입을 뽑아 내므로 구간을 더하면 타입도 따라옵니다.
export type PeriodKey = (typeof PERIODS)[number]['key'] | 'unknown';

/**
 * 숫자 없이 이름으로만 적힌 시대의 대략적인 시작 연도입니다. [찾을 글자(정규식), 연도]의 쌍입니다.
 */
const NAMED_ERAS: Array<[pattern: RegExp, year: number]> = [
  [/청동기/, -1000],
  [/헤이안/, 900],
  [/가마쿠라/, 1250],
  [/무로마치/, 1400],
  [/에도/, 1650],
  [/신라/, 500],
  [/고려/, 1000],
  [/조선/, 1450],
  [/중세/, 1200],
  [/근세/, 1600],
  [/오늘/, 2000],
];

/**
 * 시대 글(한국어)에서 가장 이른 연도를 찾습니다. 연대를 알 수 없으면 null입니다.
 * 예: '삼국시대 · 4~6세기' → 350, '기원전 2천년기' → -1500.
 */
export function earliestYear(era: string): number | null {
  // 찾은 연도 후보를 모읍니다.
  const years: number[] = [];
  // '기원전 N천년기': 그 천년기의 가운데 해로 봅니다(2천년기 → -1500).
  for (const match of era.matchAll(/기원전\s*(\d+)\s*천년기/g)) years.push(-Number(match[1]) * 1000 + 500);
  // 천년기 표기를 지워, 아래의 '세기' 찾기에 숫자가 다시 걸리지 않게 합니다.
  const withoutMillennia = era.replace(/기원전\s*\d+\s*천년기/g, '');
  // '기원전 N세기'(또는 'N~M세기'): 앞 숫자의 세기 가운데 해로 봅니다(10세기 → -950). (?:…)는 값을 잡지 않는 묶음입니다.
  for (const match of withoutMillennia.matchAll(/기원전\s*(\d+)(?:~\d+)?세기/g)) {
    years.push(-Number(match[1]) * 100 + 50);
  }
  // 기원전 표기를 지우고 남은 글에서 기원후를 찾습니다.
  const ad = withoutMillennia.replace(/기원전\s*\d+(?:~\d+)?세기/g, '');
  // 'N세기': 그 세기의 가운데 해입니다(4세기 → 350).
  for (const match of ad.matchAll(/(\d{1,2})(?:~\d{1,2})?세기/g)) years.push((Number(match[1]) - 1) * 100 + 50);
  // 네 자리 숫자는 연도 그대로 씁니다.
  for (const match of ad.matchAll(/\d{4}/g)) years.push(Number(match[0]));
  // 숫자로 적은 연대가 더 정확하므로, 없을 때만 시대 이름으로 어림합니다. 메이지는 '메이지~1934'처럼 시작을 숫자로 안 적어 따로 봅니다.
  if (/메이지/.test(era)) years.push(1870);
  // 숫자가 하나도 없으면 시대 이름표에서 찾습니다.
  if (years.length === 0) for (const [pattern, year] of NAMED_ERAS) if (pattern.test(era)) years.push(year);
  // 후보 가운데 가장 이른 해를 돌려줍니다. 하나도 없으면 null입니다.
  return years.length > 0 ? Math.min(...years) : null;
}

/**
 * 시대 글이 어느 시기 구간에 속하는지 알려 줍니다.
 */
export function periodOf(era: string): PeriodKey {
  const year = earliestYear(era);
  // 연대를 모르면 미상입니다.
  if (year === null) return 'unknown';
  // 끝 연도가 처음으로 이 해보다 큰 구간이 답입니다. 마지막 구간이 Infinity라 반드시 하나는 찾으므로 `!`를 붙입니다.
  return PERIODS.find((period) => year < period.until)!.key;
}
