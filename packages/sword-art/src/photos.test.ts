// 테스트 도구입니다.
import { describe, expect, it } from 'vitest';

// 검사할 함수입니다.
import { folderPhotos, swordCoverPhoto, swordPhotos } from './photos';

describe('도검 사진 찾기', () => {
  it('폴더 사진은 앱 주소 앞부분을 붙인 큰 것·작은 것 주소와 크기를 돌려준다', () => {
    const photos = folderPhotos('ssangsudo', '/admin');
    expect(photos).toHaveLength(5);
    expect(photos[0]).toMatchObject({
      src: '/admin/photos/swords/ssangsudo/1.webp',
      thumb: '/admin/photos/swords/ssangsudo/1-sm.webp',
    });
    expect(photos[0]?.width).toBeGreaterThan(0);
  });

  it('폴더 사진이 없는 도검은 빈 배열이고, 객체의 기본 속성 이름이 와도 사진으로 읽지 않는다', () => {
    expect(folderPhotos('no-such-sword')).toEqual([]);
    expect(folderPhotos('constructor')).toEqual([]);
  });

  it('올린 사진은 폴더 사진 뒤에 붙고, 대체 텍스트를 함께 가진다', () => {
    const photos = swordPhotos({ slug: 'ssangsudo', images: [{ url: '/api/images/a', alt: '칼날', altEn: 'Blade' }] });
    expect(photos).toHaveLength(6);
    expect(photos[5]).toEqual({ src: '/api/images/a', thumb: '/api/images/a', alt: '칼날', altEn: 'Blade' });
  });

  it('대표 사진은 폴더 사진 가운데 세로로 긴 칸에 가장 가까운 한 장이고, 폴더 사진이 없으면 올린 사진의 첫 장이다', () => {
    // 쌍수도는 세 번째 사진(세워 찍은 것)이 4:5 칸에 가장 가깝습니다.
    expect(swordCoverPhoto({ slug: 'ssangsudo' })?.src).toBe('/photos/swords/ssangsudo/3.webp');
    expect(swordCoverPhoto({ slug: 'no-photo', images: [{ url: '/api/images/a', alt: '칼날' }] })?.src).toBe(
      '/api/images/a',
    );
    // 사진이 하나도 없으면 undefined라서 부조를 그립니다.
    expect(swordCoverPhoto({ slug: 'no-photo' })).toBeUndefined();
  });
});
