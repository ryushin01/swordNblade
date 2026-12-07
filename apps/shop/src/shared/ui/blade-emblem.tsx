// 칼날 모양 로고 SVG입니다(도검 그림 패키지).
import { BladeMark } from '@snb/sword-art';

/**
 * 큰 칼날 표식입니다(바닥글·3D 무대를 열 수 없을 때).
 * 색은 부모 글자색을 따르고, 칼날 홈 색은 놓일 바탕색과 같게 className의 `[--mark-groove:#…]`로 줍니다.
 * 패키지의 컴포넌트를 shared/ui에서 한 번 감싸 두면, 화면 코드는 패키지를 직접 몰라도 됩니다.
 */
export function BladeEmblem({ className }: { className?: string }) {
  return <BladeMark className={className} />;
}
