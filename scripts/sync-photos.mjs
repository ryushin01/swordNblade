/**
 * 상품 사진 폴더(sword-photos/<slug>/)를 읽어 화면에서 쓰는 파일과 목록을 만듭니다.
 *
 * 쓰는 법: 도검의 slug와 같은 이름의 폴더에 사진(1.png, 2.png … png·jpg·webp)을 넣고 `pnpm photos`를 실행합니다
 * (`pnpm dev`도 시작할 때 한 번 실행합니다). 폴더 이름은 sword-photos/폴더이름.csv에 도검마다 적혀 있습니다.
 * 목록 카드에 쓸 대표 사진은 자동으로 고르지만, 폴더에 cover.png(jpg·webp)를 넣으면 그 사진을 씁니다(갤러리에는 넣지 않음).
 *
 * 만드는 것:
 * - apps/shop/public/photos/swords/<slug>/<n>.webp(큰 것)와 <n>-sm.webp(작은 것)
 * - apps/admin/public/photos/swords/<slug>/<n>-sm.webp(어드민 목록·수정 화면의 작은 그림)
 * - packages/sword-art/src/photos.generated.ts(어느 도검에 사진이 몇 장 있는지와 크기. 두 앱이 함께 읽음)
 *
 * 사진 내용이 그대로면 다시 만들지 않으므로(파일 해시 비교), 바뀐 것이 없을 때는 변환 도구(sharp) 없이도 끝납니다.
 */
// 해시 계산, 파일 읽기·쓰기, 경로 도구입니다.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// 저장소 루트입니다(이 파일이 scripts/ 안에 있으므로 한 단계 위).
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE = join(ROOT, 'sword-photos');
const SHOP_OUT = join(ROOT, 'apps/shop/public/photos/swords');
const ADMIN_OUT = join(ROOT, 'apps/admin/public/photos/swords');
const MANIFEST = join(ROOT, 'packages/sword-art/src/photos.generated.ts');
// 큰 사진의 가장 긴 변과 작은 사진의 가장 긴 변(px)입니다. 원본이 더 작으면 키우지 않습니다.
const LARGE = 1600;
const SMALL = 480;
// 목록 카드의 칸 비율(가로 4 : 세로 5)입니다. 이 비율에 가장 가까운 사진을 카드의 대표 사진으로 고릅니다.
const TILE_RATIO = 4 / 5;
// 대표 사진을 직접 정할 때 쓰는 파일 이름입니다.
const COVER_FILE = /^cover\.(png|jpe?g|webp)$/i;

// 지금 있는 목록을 읽습니다(해시가 같으면 변환을 건너뛰려고). 파일이 없거나 읽지 못하면 빈 목록으로 봅니다.
function readManifest() {
  if (!existsSync(MANIFEST)) return {};
  // 선언의 타입 표기 뒤(`> = `)부터 끝까지가 목록 값입니다.
  const match = readFileSync(MANIFEST, 'utf8').match(/> = (\{[\s\S]*\});\n$/);
  try {
    return match ? JSON.parse(match[1]) : {};
  } catch {
    return {};
  }
}

// 폴더 안의 사진 파일을 이름의 숫자 순서로 돌려줍니다(1, 2, 10 순. '1-Photoroom.png' 같은 이름도 됨).
function listImages(dir) {
  return readdirSync(dir)
    .filter((name) => /\.(png|jpe?g|webp)$/i.test(name) && !COVER_FILE.test(name))
    .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
}

// 사진 한 장을 큰 것·작은 것 WebP로 바꾸고 목록에 적을 값(원본 해시와 큰 판의 크기)을 돌려줍니다.
// base는 결과 파일 이름의 앞부분입니다(갤러리 사진은 순번, 대표 사진은 'cover'). before는 지난번 목록의 값입니다.
async function convert(slug, name, base, before) {
  const buffer = readFileSync(join(SOURCE, slug, name));
  const hash = createHash('sha1').update(buffer).digest('hex').slice(0, 12);
  const outputs = [
    join(SHOP_OUT, slug, `${base}.webp`),
    join(SHOP_OUT, slug, `${base}-sm.webp`),
    join(ADMIN_OUT, slug, `${base}-sm.webp`),
  ];
  // 같은 사진이고 결과 파일이 모두 있으면 그대로 둡니다.
  if (before?.hash === hash && outputs.every((file) => existsSync(file))) return before;
  // 변환 도구는 실제로 바꿀 사진이 있을 때만 불러옵니다.
  sharp ??= (await import('sharp')).default;
  for (const file of outputs) mkdirSync(dirname(file), { recursive: true });
  // 큰 것: 긴 변을 LARGE 안으로 줄여 WebP로 저장하고, 화면에 적을 실제 크기를 받습니다.
  const large = await sharp(buffer)
    .rotate()
    .resize({ width: LARGE, height: LARGE, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 82, alphaQuality: 90 })
    .toFile(outputs[0]);
  // 작은 것: 썸네일·장바구니·어드민용입니다. 쇼핑몰과 어드민에 같은 파일을 둡니다.
  const small = await sharp(buffer)
    .rotate()
    .resize({ width: SMALL, height: SMALL, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 80, alphaQuality: 90 })
    .toBuffer();
  writeFileSync(outputs[1], small);
  writeFileSync(outputs[2], small);
  converted += 1;
  return { hash, width: large.width, height: large.height };
}

const previous = readManifest();
const manifest = {};
let converted = 0;
let sharp;

const folders = existsSync(SOURCE)
  ? readdirSync(SOURCE).filter((name) => statSync(join(SOURCE, name)).isDirectory())
  : [];
for (const slug of folders.sort()) {
  // 폴더 이름은 주소에 쓰는 slug여야 합니다(영문 소문자·숫자·하이픈·밑줄).
  if (!/^[a-z0-9][a-z0-9_-]*$/.test(slug)) {
    console.error(`폴더 이름 "${slug}"은(는) slug가 아닙니다. sword-photos/폴더이름.csv의 첫 칸 이름을 쓰세요.`);
    process.exit(1);
  }
  const files = listImages(join(SOURCE, slug));
  if (files.length === 0) continue;
  const photos = [];
  for (const [index, name] of files.entries()) {
    photos.push(await convert(slug, name, String(index + 1), previous[slug]?.photos[index]));
  }
  // 직접 정한 대표 사진(cover.*)이 있으면 같은 방식으로 바꿉니다.
  const coverName = readdirSync(join(SOURCE, slug)).find((name) => COVER_FILE.test(name));
  const coverPhoto = coverName ? await convert(slug, coverName, 'cover', previous[slug]?.coverPhoto) : undefined;
  // 칸 비율에 가장 가까운 사진의 순번(0부터)을 대표 사진으로 적습니다.
  const cover = photos
    .map((photo, index) => ({ index, gap: Math.abs(photo.width / photo.height - TILE_RATIO) }))
    .sort((a, b) => a.gap - b.gap)[0].index;
  manifest[slug] = { cover, ...(coverPhoto ? { coverPhoto } : {}), photos };
}

// 원본 폴더에서 사라진 도검·사진의 결과 파일을 지웁니다.
for (const out of [SHOP_OUT, ADMIN_OUT]) {
  if (!existsSync(out)) continue;
  for (const slug of readdirSync(out)) {
    const count = manifest[slug]?.photos.length ?? 0;
    if (count === 0) {
      rmSync(join(out, slug), { recursive: true, force: true });
      continue;
    }
    for (const name of readdirSync(join(out, slug))) {
      const n = Number(name.match(/^(\d+)(-sm)?\.webp$/)?.[1]);
      // 대표 사진 파일은 cover.*를 넣어 둔 도검에서만 남깁니다.
      const keepCover = /^cover(-sm)?\.webp$/.test(name) && manifest[slug].coverPhoto;
      if (!(n >= 1 && n <= count) && !keepCover) rmSync(join(out, slug, name));
    }
  }
}

// 목록 파일을 씁니다. 내용이 같으면 건드리지 않아, 개발 서버가 쓸데없이 다시 빌드하지 않습니다.
const text = `// \`pnpm photos\`(scripts/sync-photos.mjs)가 sword-photos/ 폴더를 읽어 만든 파일입니다. 직접 고치지 않습니다.
// slug별 사진입니다. cover는 목록 카드에 쓸 사진의 순번(0부터), coverPhoto는 폴더에 cover.*를 넣어 직접 정한 대표 사진(있을 때만),
// photos는 사진마다 원본 해시와 큰 판의 크기(px)입니다.
type Photo = { hash: string; width: number; height: number };
export const SWORD_PHOTO_MANIFEST: Record<string, { cover: number; coverPhoto?: Photo; photos: Photo[] }> = ${JSON.stringify(manifest, null, 2)};
`;
if (!existsSync(MANIFEST) || readFileSync(MANIFEST, 'utf8') !== text) writeFileSync(MANIFEST, text);

const total = Object.values(manifest).reduce((sum, entry) => sum + entry.photos.length, 0);
console.log(`상품 사진: 도검 ${Object.keys(manifest).length}점 ${total}장(새로 바꾼 사진 ${converted}장)`);
if (converted > 0) {
  console.log(
    '공유 이미지는 서버를 띄운 뒤 apps/shop에서 node scripts/generate-og.mjs <주소> --only=<slug>로 다시 만듭니다.',
  );
}
