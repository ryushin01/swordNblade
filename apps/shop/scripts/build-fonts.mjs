/**
 * 한글 웹 폰트 만들기: `pnpm fonts` (확인만: `pnpm fonts --check`)
 *
 * scripts/fonts/config.json에 적은 원본 글꼴에서 굵기마다 두 가지를 만듭니다.
 *
 * 1. 화면 글자 파일 `<slug>/<slug>-<굵기>-ui.woff2`
 *    소스의 문자열·JSX 글자에 쓰인 한글·기호만 담습니다. `<slug>.css`에 들어가 첫 화면 CSS와 함께 받습니다.
 * 2. 상세 글자 파일 `<slug>/<slug>-<굵기>-detail.woff2` (설정에 `detail`이 있을 때)
 *    도검 설명·이야기처럼 상세 화면에만 나오는 긴 글(`detail.scan` 파일에서 `detail.properties` 속성 아래의 문자열)에만
 *    쓰인 글자를 담습니다. 1과 같은 `<slug>.css`에 unicode-range가 겹치지 않게 적으므로, 그 글자를 쓰는 화면(상세)만
 *    1과 함께 찾아 나란히 받고 다른 화면은 받지 않습니다. 도검 자료가 늘어도 첫 화면 글꼴이 커지지 않게 합니다.
 * 3. 조각 파일 `<slug>/<slug>-<굵기>-<번호>.woff2`
 *    Google Fonts 한국어 글꼴과 같은 글자 묶음(최대 124조각)으로 나눈 파일입니다. `<slug>-rest.css`에 들어가
 *    첫 화면 뒤에 붙고, 1·2에 없는 글자(사용자가 입력한 글자 등)를 쓸 때 그 글자가 든 조각만 받습니다.
 *
 * 화면 글자가 바뀌면 다시 실행합니다. `--check`는 1·2에 빠진 글자가 있으면 실패합니다(단위 테스트에서 씀).
 * 조각 파일은 글자가 바뀌어도 그대로라 없는 것만 만듭니다. 원본 글꼴을 바꿨으면 `--all`로 모두 다시 만듭니다.
 * 설정의 글꼴에 `license`(라이선스 원문 경로)가 있으면 만든 파일 옆에 원문을 함께 둡니다(`--check`는 빠졌는지 확인).
 */
// 글꼴 형식을 바꾸는 도구(woff2 ↔ sfnt), 글꼴 안의 글자 목록을 읽는 도구(harfbuzz), 글꼴에서 필요한 글자만 남기는 도구(subset-font)와 Node의 파일·경로 함수입니다.
import fontverter from 'fontverter';
import { Blob, Face } from 'harfbuzzjs';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import subsetFont from 'subset-font';

// TypeScript 파서가 있으면 문자열·JSX 글자만, 없으면(TypeScript 7 등) 주석까지 원문 전체를 셈(빠지는 글자가 없게)
const ts = await import('typescript').then((m) => m.default ?? m).catch(() => null);
const AST = typeof ts?.createSourceFile === 'function';

// 앱 폴더(apps/shop)의 경로와, 그 아래 파일을 글자로 읽는 도우미입니다.
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => readFile(path.join(ROOT, file), 'utf8');
// --config <경로>로 설정 파일을 고를 수 있음(앱이 여럿인 저장소). 경로는 저장소 루트 기준
const configArg = process.argv.indexOf('--config');
const configPath = configArg > -1 ? process.argv[configArg + 1] : 'scripts/fonts/config.json';
const config = JSON.parse(await read(configPath));
const SLICES = JSON.parse(await read('scripts/fonts/ko-slices.json'));
// --check: 파일을 만들지 않고 "지금 글꼴 파일에 화면 글자가 모두 들어 있는지"만 확인합니다. --all: 나머지 글자 조각까지 다시 만듭니다.
const CHECK = process.argv.includes('--check');
const ALL = process.argv.includes('--all');
const OUT = path.join(ROOT, config.outDir);
// 나머지 조각은 따로 둘 수 있음(Next.js처럼 public에 두고 주소로 붙일 때)
const REST = path.join(ROOT, config.restDir ?? config.outDir);
const HEADER = '/* pnpm fonts로 만든 파일입니다. 직접 고치지 마세요. */\n';
// 상세 화면에만 나오는 긴 글: 이 파일들에서 이 속성 아래에 있는 문자열(배열·템플릿 안 포함)
const DETAIL_SCAN = (config.detail?.scan ?? []).map((file) => path.join(ROOT, file));
const DETAIL_PROPERTIES = new Set(config.detail?.properties ?? []);
const inDetailScan = (file) => DETAIL_SCAN.some((base) => file === base || file.startsWith(`${base}${path.sep}`));

/** 'U+ac00-ac0f, U+ac11' 같은 unicode-range를 코드 포인트 집합으로 */
function parseRange(text) {
  const set = new Set();
  for (const part of text.split(',')) {
    const [a, b] = part.trim().replace(/^U\+/i, '').split('-');
    if (!a) continue;
    const lo = parseInt(a.replaceAll('?', '0'), 16);
    const hi = parseInt((b ?? a).replaceAll('?', 'f'), 16);
    for (let c = lo; c <= hi; c++) set.add(c);
  }
  return set;
}

/** 코드 포인트 집합을 이어진 구간으로 묶은 unicode-range로 */
function toRange(set) {
  const cps = [...set].sort((x, y) => x - y);
  const out = [];
  for (let i = 0; i < cps.length; i++) {
    let j = i;
    while (j + 1 < cps.length && cps[j + 1] === cps[j] + 1) j++;
    const hex = (c) => c.toString(16);
    out.push(i === j ? `U+${hex(cps[i])}` : `U+${hex(cps[i])}-${hex(cps[j])}`);
    i = j;
  }
  return out.join(', ');
}

/** 원문에 적힌 이스케이프(JS의 \uAC00·\u{1F370}, HTML의 &#xAC00;·&#44032;)를 글자로 풂 */
function unescapeAll(text) {
  // 글자 범위를 벗어난 값은 이스케이프가 아닌 것으로 보고 그대로 둠
  // 유효한 유니코드 범위면 글자로 바꾸고, 아니면 원문을 그대로 둡니다.
  const from = (code, raw) => (code <= 0x10ffff ? String.fromCodePoint(code) : raw);
  return text
    .replace(/\\u\{([0-9a-fA-F]+)\}/g, (raw, hex) => from(parseInt(hex, 16), raw))
    .replace(/\\u([0-9a-fA-F]{4})/g, (raw, hex) => from(parseInt(hex, 16), raw))
    .replace(/&#x([0-9a-fA-F]+);/g, (raw, hex) => from(parseInt(hex, 16), raw))
    .replace(/&#(\d+);/g, (raw, dec) => from(Number(dec), raw));
}

// 폴더 아래의 모든 파일 경로를 하나씩 내놓는 비동기 제너레이터입니다. `function*`과 `yield`는 "값을 하나씩 흘려보내는 함수"를 만듭니다.
async function* walk(dir) {
  if (!(await stat(dir)).isDirectory()) {
    yield dir;
    return;
  }
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (file !== OUT && file !== REST && entry.name !== 'node_modules') yield* walk(file);
    } else yield file;
  }
}

/**
 * 화면에 나올 수 있는 글자: 코드의 문자열·템플릿·JSX 글자와 JSON 등 자료 파일의 글자(주석은 뺌).
 * screen은 모든 화면, detail은 상세 화면에만 나오는 긴 글(설정의 detail)의 글자입니다.
 */
async function screenText() {
  const parts = [config.extra ?? ''];
  const detailParts = [];
  for (const dir of config.scan) {
    for await (const file of walk(path.join(ROOT, dir))) {
      // 테스트·스토리 파일의 글자는 화면에 나오지 않으므로 세지 않습니다.
      if (/\.(test|spec|stories)\.[jt]sx?$/.test(file)) continue;
      if (/\.[cm]?[jt]sx?$/.test(file)) {
        const text = await readFile(file, 'utf8');
        if (!AST) {
          parts.push(text);
          continue;
        }
        const kind = file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
        const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, false, kind);
        const detailFile = inDetailScan(file);
        // 구문 트리를 따라 내려가며 문자열·템플릿 조각·JSX 글자만 모읍니다. 주석은 트리에 없으므로 세지 않습니다.
        const visit = (node, detail) => {
          if (
            ts.isStringLiteralLike(node) ||
            ts.isTemplateHead(node) ||
            ts.isTemplateMiddle(node) ||
            ts.isTemplateTail(node) ||
            ts.isJsxText(node)
          )
            (detail ? detailParts : parts).push(node.text);
          const inDetail =
            detail || (detailFile && ts.isPropertyAssignment(node) && DETAIL_PROPERTIES.has(node.name.text));
          ts.forEachChild(node, (child) => visit(child, inDetail));
        };
        visit(source, false);
      } else if (file.endsWith('.json')) {
        // 이스케이프된 글자(\ud7a3 등)도 풀어서 세도록 문자열 값을 모음
        const text = await readFile(file, 'utf8');
        // JSON(번역 파일 등)은 값 가운데 문자열만 모읍니다. 키 이름은 화면에 나오지 않습니다.
        const collect = (value) => {
          if (typeof value === 'string') parts.push(value);
          else if (value && typeof value === 'object') for (const item of Object.values(value)) collect(item);
        };
        try {
          collect(JSON.parse(text));
        } catch {
          parts.push(text);
        }
      } else if (new RegExp(`\\.(${config.dataExtensions.join('|')})$`).test(file)) {
        parts.push(await readFile(file, 'utf8'));
      }
    }
  }
  return { screen: codePoints(parts), detail: codePoints(detailParts) };
}

/** 글자 묶음의 코드 포인트. 영문·숫자(ASCII)는 영문 글꼴이 맡으므로 뺍니다. */
// 글자마다 코드 포인트(유니코드 번호)를 구해 집합에 넣습니다. 0x7e 이하는 영문·숫자·기호(ASCII)라 뺍니다.
function codePoints(parts) {
  const set = new Set();
  for (const ch of unescapeAll(parts.join(''))) {
    const cp = ch.codePointAt(0);
    if (cp > 0x7e) set.add(cp);
  }
  return set;
}

// 글꼴 파일이 담고 있는 글자(코드 포인트)의 집합입니다. 글꼴에 없는 글자를 넣으라고 할 수는 없으므로 확인에 씁니다.
function cmapOf(sfnt) {
  const face = new Face(new Blob(sfnt), 0);
  const set = new Set(face.collectUnicodes());
  return set;
}

// @font-face 규칙 한 줄을 만듭니다. unicode-range가 있으면 브라우저는 그 범위의 글자가 화면에 있을 때만 파일을 받습니다.
const fontFace = (family, weight, url, range) =>
  `@font-face{font-family:'${family}';font-style:normal;font-weight:${weight};font-display:swap;` +
  `src:url('${url}') format('woff2');unicode-range:${range}}`;

// 이름표를 바꾸는 단계(rename-font.py)가 쓰는 파이썬입니다. Homebrew의 python3처럼 패키지 설치가 막힌 환경에서는
// 가상 환경을 만들어 그 파이썬을 FONTS_PYTHON으로 알려 줍니다:
//   python3 -m venv ~/.venvs/snb-fonts && ~/.venvs/snb-fonts/bin/pip install fonttools brotli
//   FONTS_PYTHON=~/.venvs/snb-fonts/bin/python pnpm --filter @snb/shop fonts
const PYTHON = process.env.FONTS_PYTHON ?? 'python3';

// 파일을 만들기 전에 필요한 도구가 있는지 먼저 확인합니다. 마지막 단계에서야 실패하면 글꼴 파일이 반쯤 바뀐 채로 남기 때문입니다.
// --check는 파일을 만들지 않고 파이썬도 쓰지 않으므로 확인하지 않습니다.
if (!CHECK && config.fonts.some((font) => font.rename)) {
  try {
    execFileSync(PYTHON, ['-c', 'import fontTools, brotli'], { stdio: 'ignore' });
  } catch {
    console.error(
      `${PYTHON}에서 fontTools·brotli를 찾지 못했습니다. 글꼴 파일은 바꾸지 않았습니다.\n` +
        '  python3 -m venv ~/.venvs/snb-fonts && ~/.venvs/snb-fonts/bin/pip install fonttools brotli\n' +
        '  FONTS_PYTHON=~/.venvs/snb-fonts/bin/python pnpm --filter @snb/shop fonts',
    );
    process.exit(1);
  }
}

const { screen, detail: detailText } = await screenText();
// 다른 화면에도 쓰이는 글자는 화면 글자 파일에 두고, 상세 화면의 긴 글에만 쓰인 글자만 상세 글자 파일로
const detailOnly = new Set([...detailText].filter((cp) => !screen.has(cp)));
// --check에서 빠진 글자·파일을 모으는 목록과, 확인한 글자 수입니다.
const missing = [];
let checked = 0;
let checkedDetail = 0;

// 설정에 적힌 글꼴마다(굵기마다) 화면 글자 파일·상세 글자 파일·나머지 조각을 만듭니다.
for (const font of config.fonts) {
  const { family, slug } = font;
  const dir = path.join(OUT, slug);
  const restDir = path.join(REST, slug);
  await mkdir(dir, { recursive: true });
  await mkdir(restDir, { recursive: true });
  const uiRules = [];
  const written = [];
  const restRules = [];
  const existingUi =
    CHECK && existsSync(path.join(OUT, `${slug}.css`)) ? await readFile(path.join(OUT, `${slug}.css`), 'utf8') : '';

  for (const [weight, src] of Object.entries(font.weights)) {
    const original = await readFile(path.join(ROOT, src));
    const cmap = cmapOf(await fontverter.convert(original, 'sfnt'));
    // 화면 글자·상세 글자 가운데 이 글꼴이 실제로 가진 글자만 남깁니다.
    const ui = new Set([...screen].filter((cp) => cmap.has(cp)));
    const detail = new Set([...detailOnly].filter((cp) => cmap.has(cp)));

    if (CHECK) {
      // CSS의 unicode-range와 실제 글자 파일의 글자 목록을 모두 확인(상세 글자는 화면 글자 파일에 있어도 됨)
      const covered = async (name) => {
        const file = path.join(dir, name);
        if (!existsSync(file)) return null;
        const rule = existingUi.split('\n').find((line) => line.includes(`/${name}'`));
        const declared = rule ? parseRange(rule.match(/unicode-range:([^}]+)/)[1]) : new Set();
        const inFile = cmapOf(await fontverter.convert(await readFile(file), 'sfnt'));
        return (cp) => declared.has(cp) && inFile.has(cp);
      };
      const uiPath = path.join(dir, `${slug}-${weight}-ui.woff2`);
      const inUi = await covered(path.basename(uiPath));
      if (!inUi) {
        missing.push(`${family} ${weight}: ${path.relative(ROOT, uiPath)} 파일이 없습니다`);
        continue;
      }
      const inDetail = detail.size ? ((await covered(`${slug}-${weight}-detail.woff2`)) ?? (() => false)) : () => false;
      const lack = [...ui, ...detail].filter((cp) => !inUi(cp) && !(detail.has(cp) && inDetail(cp)));
      if (lack.length) missing.push(`${family} ${weight}: ${String.fromCodePoint(...lack)}`);
      checked = Math.max(checked, ui.size);
      checkedDetail = Math.max(checkedDetail, detail.size);
      continue;
    }

    const uiName = `${slug}-${weight}-ui.woff2`;
    // 원본 글꼴에서 화면 글자만 남긴 woff2 파일을 만들고, 그 파일을 가리키는 @font-face 규칙을 모읍니다.
    const uiFont = await subsetFont(original, String.fromCodePoint(...ui), {
      targetFormat: 'woff2',
    });
    await writeFile(path.join(dir, uiName), uiFont);
    written.push(path.join(dir, uiName));
    uiRules.push(fontFace(family, weight, `./${slug}/${uiName}`, toRange(ui)));
    let detailFont = null;
    if (detail.size) {
      const detailName = `${slug}-${weight}-detail.woff2`;
      detailFont = await subsetFont(original, String.fromCodePoint(...detail), { targetFormat: 'woff2' });
      await writeFile(path.join(dir, detailName), detailFont);
      written.push(path.join(dir, detailName));
      uiRules.push(fontFace(family, weight, `./${slug}/${detailName}`, toRange(detail)));
    }

    for (const [index, range] of SLICES.entries()) {
      const inFont = [...parseRange(range)].filter((cp) => cmap.has(cp));
      if (!inFont.length) continue;
      const name = `${slug}-${weight}-${String(index).padStart(3, '0')}.woff2`;
      // 이름을 바꾸는 글꼴은 이전 실행에서 이름 바꾸기가 실패했을 수 있어 늘 다시 만듦
      if (ALL || font.rename || !existsSync(path.join(restDir, name))) {
        const piece = await subsetFont(original, String.fromCodePoint(...inFont), { targetFormat: 'woff2' });
        await writeFile(path.join(restDir, name), piece);
        written.push(path.join(restDir, name));
      }
      // 화면·상세 글자 파일에 있는 글자는 빼서, 같은 글자를 두 파일에서 받지 않게 함
      const rest = new Set(inFont.filter((cp) => !ui.has(cp) && !detail.has(cp)));
      if (rest.size)
        restRules.push({
          index,
          weight,
          rule: fontFace(family, weight, `./${slug}/${name}`, toRange(rest)),
        });
    }
    console.log(
      `${family} ${weight}: 화면 글자 ${ui.size}자 (${(uiFont.length / 1024).toFixed(1)}KB)` +
        (detailFont ? `, 상세 글자 ${detail.size}자 (${(detailFont.length / 1024).toFixed(1)}KB)` : ''),
    );
  }

  // 글꼴 라이선스 원문(OFL.txt 등)을 만든 파일 옆에 둠. OFL은 글꼴을 다시 배포할 때 라이선스를 함께 두도록 정함
  if (font.license) {
    const name = path.basename(font.license);
    if (CHECK) {
      for (const d of new Set([dir, restDir]))
        if (!existsSync(path.join(d, name)))
          missing.push(`${family}: ${path.relative(ROOT, path.join(d, name))} 라이선스 파일이 없습니다`);
    } else {
      const text = await readFile(path.join(ROOT, font.license));
      for (const d of new Set([dir, restDir])) await writeFile(path.join(d, name), text);
    }
  }

  if (CHECK) continue;
  await writeFile(path.join(OUT, `${slug}.css`), `${HEADER}${uiRules.join('\n')}\n`);
  // 같은 조각 번호의 굵기들을 이웃하게 두어 gzip이 반복되는 unicode-range를 줄이게 함
  restRules.sort((a, b) => a.index - b.index || Number(a.weight) - Number(b.weight));
  await writeFile(path.join(REST, `${slug}-rest.css`), `${HEADER}${restRules.map((r) => r.rule).join('\n')}\n`);
  // OFL 예약 이름이 있는 글꼴은 줄인 파일의 이름표도 바꿈(fontTools 필요. 맨 위의 PYTHON과 미리 확인 참고)
  if (font.rename && written.length)
    execFileSync(PYTHON, [path.join(ROOT, 'scripts/fonts/rename-font.py'), family, ...written], {
      stdio: 'inherit',
    });
}

if (CHECK) {
  if (missing.length) {
    console.error(`화면 글자 파일에 없는 글자가 있습니다. pnpm fonts로 다시 만드세요.\n${missing.join('\n')}`);
    process.exit(1);
  }
  console.log(
    checkedDetail
      ? `OK: 화면 글자 ${checked}자와 상세 글자 ${checkedDetail}자가 모두 글자 파일에 있습니다.`
      : `OK: 화면 글자 ${checked}자가 모두 화면 글자 파일에 있습니다.`,
  );
}
