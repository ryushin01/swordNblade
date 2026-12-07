// 'use client': 화면에 붙어 있는 동안 값을 기억하는 훅(useState)을 씁니다.
'use client';

// useState: 다시 그려도 유지되는 값을 기억합니다. 여기서는 잠금 객체를 한 번만 만들어 두는 데 씁니다.
import { useState } from 'react';

/** 제출 잠금입니다. */
export interface SubmitLock {
  /** 지금 잠겨 있는지입니다. 입력 검사를 하기 전에 "이미 보내는 중이면 그만두기"에 씁니다. */
  isLocked: () => boolean;
  /** 잠겨 있지 않으면 잠그고 true를, 이미 잠겨 있으면 false를 돌려줍니다. */
  acquire: () => boolean;
  /** 잠금을 풉니다(요청이 끝났을 때). */
  release: () => void;
}

/**
 * 같은 요청을 두 번 보내지 않게 막는 잠금입니다(결제·가입 버튼을 빠르게 두 번 누를 때).
 *
 * 버튼의 disabled만으로는 모자랍니다. 상태(state)는 다음 렌더에야 바뀌므로, 같은 프레임 안의 두 번째 클릭은
 * 아직 "보내는 중이 아님"으로 보입니다. 잠금은 일반 변수라 바꾸는 즉시 읽혀 두 번째 클릭을 바로 걸러 냅니다.
 *
 * 쓰는 법:
 *   const lock = useSubmitLock();
 *   if (!lock.acquire()) return;          // 이미 보내는 중이면 그만둠
 *   mutate(body, { onSettled: lock.release });
 * 입력 검사가 사이에 있으면 `if (lock.isLocked()) return;` → 검사 → `lock.acquire();` 순서로 씁니다.
 */
export function useSubmitLock(): SubmitLock {
  // useState에 "만드는 함수"를 주면 처음 그릴 때 한 번만 실행됩니다. 그래서 다시 그려도 같은 잠금 객체를 줍니다
  // (effect의 의존성에 넣어도 다시 돌지 않음). 값을 바꾸는 함수(setState)는 쓰지 않습니다.
  const [lock] = useState<SubmitLock>(() => {
    // 잠겼는지입니다. 화면에 보여 줄 값이 아니라 state로 두지 않고, 이 함수 안의 변수(클로저)로 기억합니다.
    // 변수는 바꾸는 즉시 읽히므로 같은 프레임의 두 번째 클릭도 바로 걸러 냅니다.
    let locked = false;
    return {
      isLocked: () => locked,
      acquire: () => {
        if (locked) return false;
        locked = true;
        return true;
      },
      release: () => {
        locked = false;
      },
    };
  });
  return lock;
}
