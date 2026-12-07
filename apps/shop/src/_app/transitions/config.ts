// LinearIntegrator: 일정한 속도로 움직이는 계산기, withOverride: 전환의 일부 동작을 바꿔 끼우는 도우미입니다.
import { LinearIntegrator, withOverride } from '@ssgoi/react';
// fade: 흐려지며 바뀌는 전환, hero: 한 요소가 다음 화면의 요소로 "날아가는" 전환입니다.
import { fade, hero } from '@ssgoi/react/view-transitions';

// 설정과 전환의 타입입니다.
import type { SsgoiConfig, Transition } from '@ssgoi/react';

/**
 * hero 전환의 출발 주소입니다(카드 부조 → 상세의 큰 부조).
 * 영어 주소(/en/...)는 규칙에 그대로 적습니다. middleware로 언어 접두어를 떼면
 * 언어를 바꿀 때 같은 화면끼리의 이동으로 보여, 떠나는 화면이 지워지지 않고 남습니다.
 */
// 설정 객체는 컴포넌트 밖에 둡니다. 렌더마다 새로 만들면 전환 엔진이 다시 만들어져 저장된 스크롤 위치를 잃습니다.
const HERO_FROM = ['/', '/swords/*', '/en', '/en/swords/*'];
// hero 전환의 도착 주소(도검 상세)입니다.
const HERO_TO = ['/swords/*', '/en/swords/*'];

/**
 * 전환 규칙을 만듭니다. 스크롤은 규칙이 정합니다(SSGOI 자동 정책).
 * - 나머지 이동은 `from: '/**', to: '/**'` 쌍 규칙의 fade. 새로 가는 화면은 맨 위에서 열고, 뒤로 가면 보던 자리로 돌아옵니다.
 *   `on: '/**'`로 두면 두 화면이 같은 범위 안이라 둘 다 처음 위치로 돌아가, 뒤로 가도 검의 회랑이 맨 위로 갔습니다.
 * 인자로 "전환을 만드는 함수"를 받아, 움직이는 설정과 줄인 설정이 같은 규칙 틀을 함께 씁니다.
 */
const rules = (transition: (kind: 'fade' | 'hero') => Transition) => [
  // 기본 규칙입니다. priority가 낮아 다른 규칙이 맞으면 그쪽이 이깁니다.
  { priority: -100, from: '/**', to: '/**', transition: transition('fade') },
  // 목록·상세에서 상세로 갈 때의 hero 규칙입니다.
  { from: HERO_FROM, to: HERO_TO, transition: transition('hero') },
];

/**
 * 검의 회랑·함께 볼 도검·최근 본 도검의 카드를 누르면 카드의 부조(data-hero-exit-key)가
 * 상세 화면의 큰 부조(data-hero-enter-key)로 날아갑니다. 나머지 이동은 fade. 뒤로 가면 반대로 움직입니다.
 */
export const motionConfig: SsgoiConfig = {
  transitions: rules((kind) => (kind === 'hero' ? hero({ type: 'fade', variant: 'smooth' }) : fade())),
};

/**
 * 한 프레임 안에 끝나는 전환으로 바꿉니다. 움직임은 보이지 않고, 규칙의 스크롤 정책(뒤로 가면 보던 자리)은 그대로 씁니다.
 */
const instant = (transition: Transition) =>
  withOverride(transition, {
    // 앞으로 갈 때와 뒤로 갈 때 모두 0.001초짜리 움직임으로 바꿉니다.
    forward: ({ animation }) => void animation.set({ integrator: new LinearIntegrator({ durationSec: 0.001 }) }),
    backward: ({ animation }) => void animation.set({ integrator: new LinearIntegrator({ durationSec: 0.001 }) }),
  });

/**
 * 동작 줄이기(prefers-reduced-motion)를 켜면 움직이지 않는 설정입니다. SSGOI는 이 설정을 스스로 읽지 않습니다.
 * 규칙을 비우면(transitions: []) 맞는 규칙이 없어 SSGOI가 들어오는 화면을 맨 위로 보내므로, 뒤로 가도
 * 보던 자리를 잃었습니다. 같은 규칙을 두고 전환만 즉시 끝나게 합니다.
 */
export const reducedConfig: SsgoiConfig = {
  transitions: rules((kind) => instant(kind === 'hero' ? hero({ type: 'fade' }) : fade())),
};

/**
 * 동작 줄이기 여부에 따라 설정을 고릅니다. 항상 미리 만들어 둔 같은 객체를 돌려줍니다.
 */
export const selectConfig = (reduced: boolean) => (reduced ? reducedConfig : motionConfig);
