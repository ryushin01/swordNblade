/**
 * 부조 그림 대신 사진으로 보여 줄 도검의 사진 목록입니다.
 * 사진 파일은 `public/photos/swords/<slug>/`에 있고(저장소 파일이라 오프라인에서도 뜸), 여기에 적은 도검만 사진을 씁니다.
 * Mock DB(브라우저 저장값)에 넣지 않고 코드에 두어, 이미 저장된 데이터를 옮기지 않아도 바로 반영됩니다.
 */

// 사진이 보여 주는 장면입니다. 갤러리의 번역 키(Gallery.*)와 이름이 같습니다.
export type SwordPhotoView = 'full' | 'withScabbard' | 'upright' | 'hilt' | 'tip';

export interface SwordPhoto {
  view: SwordPhotoView;
  // 큰 사진과, 카드·썸네일에 쓰는 작은 사진의 주소입니다.
  src: string;
  thumb: string;
  // 원본 크기(px)입니다. <img>에 적어 두면 사진이 뜨기 전에도 자리가 잡혀 화면이 밀리지 않습니다.
  width: number;
  height: number;
}

// 한 장의 정보를 만듭니다. 파일 이름은 장면 이름을 소문자·하이픈으로 적은 것입니다.
const photo = (slug: string, view: SwordPhotoView, file: string, width: number, height: number): SwordPhoto => ({
  view,
  src: `/photos/swords/${slug}/${file}.webp`,
  thumb: `/photos/swords/${slug}/${file}-sm.webp`,
  width,
  height,
});

// slug별 사진입니다. gallery는 상세 갤러리에 보이는 순서이고, cover는 세로로 긴 목록 카드에 쓸 한 장입니다.
const PHOTOS: Record<string, { cover: SwordPhoto; gallery: SwordPhoto[] }> = {
  ssangsudo: {
    cover: photo('ssangsudo', 'upright', 'upright', 864, 1152),
    gallery: [
      photo('ssangsudo', 'full', 'full', 1188, 832),
      photo('ssangsudo', 'withScabbard', 'scabbard', 1344, 756),
      photo('ssangsudo', 'upright', 'upright', 864, 1152),
      photo('ssangsudo', 'hilt', 'hilt', 1344, 756),
      photo('ssangsudo', 'tip', 'tip', 1344, 756),
    ],
  },
};

/** 상세 갤러리에 보여 줄 사진들입니다. 사진이 없는 도검은 undefined라서 부조 그림을 그대로 씁니다. */
export const swordPhotos = (slug: string): SwordPhoto[] | undefined => PHOTOS[slug]?.gallery;

/** 목록 카드·장바구니에 쓸 대표 사진입니다. 없으면 undefined입니다. */
export const swordCoverPhoto = (slug: string): SwordPhoto | undefined => PHOTOS[slug]?.cover;

/** 사진이 있는 도검의 slug 목록입니다(파일이 모두 있는지 검사하는 테스트가 씁니다). */
export const SWORD_PHOTO_SLUGS = Object.keys(PHOTOS);
