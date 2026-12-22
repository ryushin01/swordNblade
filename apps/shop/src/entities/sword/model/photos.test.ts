// 파일이 있는지 확인하는 Node 함수와 경로를 만드는 함수입니다.
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
// 테스트 도구입니다.
import { describe, expect, it } from 'vitest';

// 검사할 함수들입니다.
import { SWORD_PHOTO_SLUGS, swordCoverPhoto, swordPhotos } from './photos';

describe('swordPhotos', () => {
  it('쌍수도는 사진 다섯 장을 전체 모습부터 돌려준다', () => {
    expect(swordPhotos('ssangsudo')?.map((item) => item.view)).toEqual([
      'full',
      'withScabbard',
      'upright',
      'hilt',
      'tip',
    ]);
  });

  it('사진이 없는 도검은 undefined라서 부조 그림을 쓴다', () => {
    expect(swordPhotos('claymore')).toBeUndefined();
    expect(swordCoverPhoto('claymore')).toBeUndefined();
  });

  it('적어 둔 사진 파일(큰 것·작은 것)이 public 폴더에 모두 있다', () => {
    // 테스트는 apps/shop에서 돌므로 public 기준 경로로 바꿔 확인합니다.
    const files = SWORD_PHOTO_SLUGS.flatMap((slug) => [...(swordPhotos(slug) ?? []), swordCoverPhoto(slug)!]).flatMap(
      (item) => [item.src, item.thumb],
    );
    expect(files.filter((file) => !existsSync(resolve(`public${file}`)))).toEqual([]);
  });
});
