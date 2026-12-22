// `pnpm photos`(scripts/sync-photos.mjs)가 sword-photos/ 폴더를 읽어 만든 파일입니다. 직접 고치지 않습니다.
// slug별 사진입니다. cover는 목록 카드에 쓸 사진의 순번(0부터), coverPhoto는 폴더에 cover.*를 넣어 직접 정한 대표 사진(있을 때만),
// photos는 사진마다 원본 해시와 큰 판의 크기(px)입니다.
type Photo = { hash: string; width: number; height: number };
export const SWORD_PHOTO_MANIFEST: Record<string, { cover: number; coverPhoto?: Photo; photos: Photo[] }> = {
  "ssangsudo": {
    "cover": 2,
    "photos": [
      {
        "hash": "e74244fb39a0",
        "width": 1188,
        "height": 832
      },
      {
        "hash": "588873bdee48",
        "width": 1344,
        "height": 756
      },
      {
        "hash": "9cf4df50cb66",
        "width": 864,
        "height": 1152
      },
      {
        "hash": "61afb80e75f0",
        "width": 1344,
        "height": 756
      },
      {
        "hash": "9009ebef1ae5",
        "width": 1344,
        "height": 756
      }
    ]
  }
};
