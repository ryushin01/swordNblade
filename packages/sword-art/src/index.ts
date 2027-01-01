// @snb/sword-art 패키지의 공개 API입니다. 도검 그림을 이미지 파일 없이 코드(SVG)로 그리고, 사진이 있는 도검의 사진을 찾아 줍니다.
// 좌표 계산 함수들입니다(화면 영역, 손잡이 배치 등).
export {
  bladeWidthAt,
  CATALOG_SIDE,
  focusViewBox,
  hiltLayout,
  localBounds,
  type ReliefFocus,
  squareViewBox,
} from './geometry';
// 칼날 로고입니다.
export { BladeMark, type BladeMarkProps } from './Logo';
// 부조 대신 보여 줄 사진(폴더 사진·어드민에서 올린 사진)을 찾는 함수입니다.
export { folderPhotos, swordCoverPhoto, type SwordPhoto, swordPhotos } from './photos';
// `pnpm photos`가 만든 사진 목록입니다(검사와 안내 표가 씀).
export { SWORD_PHOTO_MANIFEST } from './photos.generated';
// 도검 부조(돋을새김) SVG 컴포넌트입니다.
export { SwordRelief, type SwordReliefProps } from './SwordRelief';
// 여러 도검의 윤곽을 코등이에 맞춰 겹쳐 그리는 SVG입니다(비교 화면).
export { overlayFrame, SwordOverlay, type SwordOverlayProps } from './SwordOverlay';
