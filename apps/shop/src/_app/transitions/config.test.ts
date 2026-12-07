// Vitest 함수를 직접 가져옵니다.
import { describe, expect, it } from 'vitest';

// 테스트 대상(움직이는 설정·줄인 설정·고르는 함수)입니다.
import { motionConfig, reducedConfig, selectConfig } from './config';

// SSGOI 규칙에서 테스트가 보는 속성만 적은 타입입니다.
type Rule = { on?: string; from?: string | string[]; to?: string | string[]; priority?: number };
// 설정에서 규칙 목록을 꺼냅니다. 라이브러리 타입이 복잡해 테스트에서만 단언으로 단순하게 봅니다.
const rulesOf = (config: typeof motionConfig) => config.transitions as unknown as Rule[];

describe('화면 전환 설정', () => {
  it('동작 줄이기를 켜면 줄인 설정을 쓰고, 같은 설정 객체를 돌려준다(엔진을 다시 만들지 않게)', () => {
    // toBe는 "같은 객체인지"(참조)를 봅니다. 매번 새 객체를 만들면 전환 엔진이 다시 만들어집니다.
    expect(selectConfig(true)).toBe(reducedConfig);
    expect(selectConfig(false)).toBe(motionConfig);
    expect(selectConfig(true)).toBe(selectConfig(true));
  });

  it('검의 회랑과 상세에서 상세로 갈 때는 hero, 나머지는 쌍 규칙의 fade', () => {
    // 첫 규칙은 모든 이동의 기본(fade, 낮은 우선순위)이고,
    const rules = rulesOf(motionConfig);
    expect(rules[0]).toMatchObject({ from: '/**', to: '/**', priority: -100 });
    // 둘째 규칙은 목록·상세 → 상세 이동(hero)입니다.
    expect(rules[1]).toMatchObject({
      from: ['/', '/swords/*', '/en', '/en/swords/*'],
      to: ['/swords/*', '/en/swords/*'],
    });
  });

  it('나머지 이동을 on 규칙으로 두지 않는다(뒤로 가도 보던 자리를 잃음)', () => {
    // on 규칙이 하나도 없어야 합니다.
    expect(rulesOf(motionConfig).some((rule) => rule.on !== undefined)).toBe(false);
  });

  it('동작 줄이기에서도 규칙을 비우지 않는다(맞는 규칙이 없으면 뒤로 가도 맨 위로 감)', () => {
    // 줄인 설정도 규칙의 범위는 같아야 합니다(전환만 즉시 끝남).
    expect(rulesOf(reducedConfig).map(({ from, to, priority }) => ({ from, to, priority }))).toEqual(
      rulesOf(motionConfig).map(({ from, to, priority }) => ({ from, to, priority })),
    );
  });

  it('언어 접두어를 떼는 middleware를 쓰지 않는다(언어를 바꿀 때 떠나는 화면이 남지 않게)', () => {
    // middleware가 없어야 합니다.
    expect(motionConfig.middleware).toBeUndefined();
    expect(reducedConfig.middleware).toBeUndefined();
  });
});
