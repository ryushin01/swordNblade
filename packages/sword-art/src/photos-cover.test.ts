// 테스트 도구입니다. vi.mock으로 사진 목록을 시험용 값으로 바꿉니다.
import { describe, expect, it, vi } from 'vitest';

// 검사할 함수입니다.
import { folderPhotos, swordCoverPhoto } from './photos';

// 폴더에 cover.*를 넣은 도검(with-cover)과 넣지 않은 도검(auto)이 있는 목록입니다.
vi.mock('./photos.generated', () => ({
  SWORD_PHOTO_MANIFEST: {
    'with-cover': {
      cover: 0,
      coverPhoto: { hash: 'c', width: 800, height: 1000 },
      photos: [{ hash: 'a', width: 1600, height: 900 }],
    },
    auto: {
      cover: 1,
      photos: [
        { hash: 'a', width: 1600, height: 900 },
        { hash: 'b', width: 800, height: 1000 },
      ],
    },
  },
}));

describe('대표 사진 고르기', () => {
  it('폴더에 cover 파일을 넣은 도검은 그 사진을 대표로 쓰고, 갤러리에는 넣지 않는다', () => {
    expect(swordCoverPhoto({ slug: 'with-cover' }, '/admin')).toEqual({
      src: '/admin/photos/swords/with-cover/cover.webp',
      thumb: '/admin/photos/swords/with-cover/cover-sm.webp',
      width: 800,
      height: 1000,
    });
    expect(folderPhotos('with-cover').map((photo) => photo.src)).toEqual(['/photos/swords/with-cover/1.webp']);
  });

  it('cover 파일이 없으면 목록이 고른 순번의 사진을 쓴다', () => {
    expect(swordCoverPhoto({ slug: 'auto' })?.src).toBe('/photos/swords/auto/2.webp');
  });
});
