import { BladeMark } from '@snb/sword-art';

/**
 * 큰 칼날 표식(바닥글·3D 무대를 열 수 없을 때). 색은 부모 글자색을 따르고, 칼날 홈 색은
 * 놓일 바탕색과 같게 className의 `[--mark-groove:#…]`로 줍니다.
 */
export function BladeEmblem({ className }: { className?: string }) {
  return <BladeMark className={className} />;
}
