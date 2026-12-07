// @snb/sword-art 패키지의 공개 API입니다. 도검 그림을 이미지 파일 없이 코드(SVG)로 그립니다.
// 좌표 계산 함수들입니다(화면 영역, 손잡이 배치 등).
export { CATALOG_SIDE, focusViewBox, hiltLayout, localBounds, type ReliefFocus, squareViewBox } from './geometry';
// 칼날 로고입니다.
export { BladeMark, type BladeMarkProps } from './Logo';
// 도검 부조(돋을새김) SVG 컴포넌트입니다.
export { SwordRelief, type SwordReliefProps } from './SwordRelief';
