// 해시 계산, 파일 확인·읽기, 경로 도구입니다.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

// 분류 이름표, 실제 시드 도검, `pnpm photos`가 만든 사진 목록입니다.
import { CATEGORY_LABEL } from '@snb/domain';
import { SEED_SWORDS } from '@snb/mocks';
import { SWORD_PHOTO_MANIFEST } from '@snb/sword-art';

// 저장소 루트입니다(테스트는 apps/shop에서 돕니다).
const ROOT = resolve('../..');
const SOURCE = join(ROOT, 'sword-photos');

describe('상품 사진 폴더(sword-photos)', () => {
  // 폴더 안의 사진 파일을 스크립트와 같은 순서(이름의 숫자 순)로 읽습니다.
  const folders = readdirSync(SOURCE).filter((name) => statSync(join(SOURCE, name)).isDirectory());
  const imagesOf = (slug: string) =>
    readdirSync(join(SOURCE, slug))
      // cover.*는 직접 정한 대표 사진이라 갤러리 순서에 넣지 않습니다.
      .filter((name) => /\.(png|jpe?g|webp)$/i.test(name) && !/^cover\./i.test(name))
      .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));

  it('폴더 이름은 모두 시드 도검의 slug다', () => {
    const slugs = new Set(SEED_SWORDS.map((sword) => sword.slug));
    expect(folders.filter((slug) => !slugs.has(slug))).toEqual([]);
  });

  it('목록 파일이 폴더의 사진과 맞는다(다르면 pnpm photos를 실행)', () => {
    const expected = Object.fromEntries(
      folders
        .filter((slug) => imagesOf(slug).length > 0)
        .map((slug) => [
          slug,
          imagesOf(slug).map((name) =>
            createHash('sha1')
              .update(readFileSync(join(SOURCE, slug, name)))
              .digest('hex')
              .slice(0, 12),
          ),
        ]),
    );
    const actual = Object.fromEntries(
      Object.entries(SWORD_PHOTO_MANIFEST).map(([slug, entry]) => [slug, entry.photos.map((photo) => photo.hash)]),
    );
    expect(actual).toEqual(expected);
  });

  it('목록에 적힌 사진 파일이 쇼핑몰과 어드민의 public 폴더에 모두 있다', () => {
    const files = Object.entries(SWORD_PHOTO_MANIFEST).flatMap(([slug, entry]) =>
      entry.photos.flatMap((_, index) => [
        `apps/shop/public/photos/swords/${slug}/${index + 1}.webp`,
        `apps/shop/public/photos/swords/${slug}/${index + 1}-sm.webp`,
        `apps/admin/public/photos/swords/${slug}/${index + 1}-sm.webp`,
      ]),
    );
    expect(files.filter((file) => !existsSync(join(ROOT, file)))).toEqual([]);
  });

  it('도검마다 어느 폴더에 무엇을 넣는지 적은 안내 표(폴더이름.csv)가 시드와 맞는다', async () => {
    // 칸 안의 큰따옴표는 두 번 써서 감쌉니다(CSV 규칙).
    const cell = (value: string) => `"${value.replaceAll('"', '""')}"`;
    const rows = [
      ['폴더 이름(slug)', '이름', '영문 이름', '원어 이름', '분류', '사진 넣는 폴더', '파일 이름 예시'],
      ...SEED_SWORDS.map((sword) => [
        sword.slug,
        sword.name,
        sword.nameEn,
        sword.nameOriginal,
        CATEGORY_LABEL[sword.category],
        `sword-photos/${sword.slug}/`,
        '1.png, 2.png, 3.png (png·jpg·webp, 이름의 숫자 순서대로 보임)',
      ]),
    ];
    // 맨 앞의 BOM(\uFEFF)은 엑셀이 한글을 깨뜨리지 않고 열게 하는 표시입니다.
    const csv = `\uFEFF${rows.map((row) => row.map(cell).join(',')).join('\n')}\n`;
    // 파일이 없으면 만들고, 있으면 내용이 같은지 봅니다. 도검을 더했으면 `vitest -u`로 다시 만듭니다.
    await expect(csv).toMatchFileSnapshot(join(SOURCE, '폴더이름.csv'));
  });
});
