/**
 * 도검을 부조 대신 사진으로 보여 줄 때 쓰는 함수들입니다. 규칙은 하나입니다: 사진이 있으면 사진, 없으면 부조.
 * 사진은 두 곳에서 옵니다.
 * - 폴더 사진: 저장소의 sword-photos/<slug>/에 넣은 파일(`pnpm photos`가 목록과 WebP를 만듦)
 * - 올린 사진: 어드민 상품 수정에서 올린 사진(도검의 images)
 */
// `pnpm photos`가 만든 목록입니다.
import { SWORD_PHOTO_MANIFEST } from './photos.generated';

export interface SwordPhoto {
  // 큰 사진과, 카드·썸네일에 쓰는 작은 사진의 주소입니다. 올린 사진은 작은 판이 없어 둘이 같습니다.
  src: string;
  thumb: string;
  // 큰 판의 크기(px)입니다. 폴더 사진에만 있습니다.
  width?: number;
  height?: number;
  // 올린 사진에 어드민이 적은 대체 텍스트입니다. 폴더 사진에는 없어 화면이 '이름 + 순번'으로 붙입니다.
  alt?: string;
  altEn?: string;
}

// 사진을 고르는 데 필요한 도검 값입니다.
type PhotoSource = { slug: string; images?: { url: string; alt: string; altEn?: string }[] };

/**
 * 폴더 사진 목록입니다. 없으면 빈 배열입니다.
 * base는 앱의 주소 앞부분입니다(쇼핑몰은 '', 어드민은 '/admin'). 사진 파일이 각 앱의 public 폴더에 있어서 필요합니다.
 */
export function folderPhotos(slug: string, base = ''): SwordPhoto[] {
  // Object.hasOwn: 'constructor' 같은 이름이 slug로 들어와도 객체의 기본 속성을 읽지 않게 합니다.
  const entry = Object.hasOwn(SWORD_PHOTO_MANIFEST, slug) ? SWORD_PHOTO_MANIFEST[slug] : undefined;
  return (entry?.photos ?? []).map((photo, index) => ({
    src: `${base}/photos/swords/${slug}/${index + 1}.webp`,
    thumb: `${base}/photos/swords/${slug}/${index + 1}-sm.webp`,
    width: photo.width,
    height: photo.height,
  }));
}

/** 도검의 모든 사진입니다: 폴더 사진 뒤에 올린 사진을 잇습니다. 비어 있으면 부조를 그립니다. */
export function swordPhotos(sword: PhotoSource, base = ''): SwordPhoto[] {
  return [
    ...folderPhotos(sword.slug, base),
    ...(sword.images ?? []).map((image) => ({ src: image.url, thumb: image.url, alt: image.alt, altEn: image.altEn })),
  ];
}

/**
 * 목록 카드·장바구니·어드민 표에 쓸 대표 사진입니다.
 * 폴더에 cover.*를 넣었으면 그 사진, 아니면 폴더 사진 가운데 칸 비율에 가장 가까운 한 장, 폴더 사진이 없으면 올린 사진의 첫 장입니다.
 */
export function swordCoverPhoto(sword: PhotoSource, base = ''): SwordPhoto | undefined {
  const folder = folderPhotos(sword.slug, base);
  if (folder.length > 0) {
    const entry = SWORD_PHOTO_MANIFEST[sword.slug];
    // 직접 정한 대표 사진은 갤러리 사진과 따로 cover.webp로 저장돼 있습니다.
    if (entry?.coverPhoto) {
      return {
        src: `${base}/photos/swords/${sword.slug}/cover.webp`,
        thumb: `${base}/photos/swords/${sword.slug}/cover-sm.webp`,
        width: entry.coverPhoto.width,
        height: entry.coverPhoto.height,
      };
    }
    return folder[entry?.cover ?? 0] ?? folder[0];
  }
  return swordPhotos(sword, base)[0];
}
