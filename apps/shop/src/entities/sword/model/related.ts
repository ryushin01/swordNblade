// 도검 타입입니다.
import type { Sword } from '@snb/domain';

/**
 * 함께 볼 도검을 고릅니다. 같은 지역·같은 형태를 먼저, 그다음 같은 지역의 다른 형태를 고릅니다. 자기 자신은 뺍니다.
 * <T extends Pick<…>>: id·category·kind만 있으면 어떤 모양의 도검이든 받고, 받은 모양 그대로 돌려줍니다.
 */
export function relatedSwords<T extends Pick<Sword, 'id' | 'category' | 'kind'>>(sword: T, all: T[], limit = 4): T[] {
  // 자기 자신을 빼고 같은 분류(지역)의 도검만 남깁니다.
  const others = all.filter((item) => item.id !== sword.id && item.category === sword.category);
  return [
    // 같은 형태를 앞에,
    ...others.filter((item) => item.kind === sword.kind),
    // 다른 형태를 뒤에 이어 붙입니다.
    ...others.filter((item) => item.kind !== sword.kind),
    // 앞에서 limit개(기본 4개)만 씁니다.
  ].slice(0, limit);
}
