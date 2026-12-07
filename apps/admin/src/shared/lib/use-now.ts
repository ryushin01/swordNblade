// 'use client': 브라우저 시계와 타이머를 쓰는 훅입니다.
'use client';

// React 바깥의 값(시계)을 읽고 바뀌면 다시 그리게 하는 훅입니다.
import { useSyncExternalStore } from 'react';

// 1분(밀리초)과, 시각을 분의 시작으로 내리는 함수입니다.
const MINUTE = 60_000;
const toMinute = (time: number) => time - (time % MINUTE);

/**
 * 분이 바뀔 때마다 React에 알립니다.
 */
function subscribe(onChange: () => void) {
  let timer: ReturnType<typeof setTimeout>;
  const schedule = () => {
    // 다음 분의 시작에 맞춰 타이머를 걸고, 울리면 알린 뒤 다시 겁니다.
    timer = setTimeout(
      () => {
        onChange();
        schedule();
      },
      MINUTE - (Date.now() % MINUTE),
    );
  };
  schedule();
  return () => clearTimeout(timer);
}

// 지금 시각을 분 단위로 내린 값입니다.
const currentMinute = () => toMinute(Date.now());

/**
 * 할인 기간을 가르는 '지금'(분 단위 ms)입니다. 분이 바뀌면 다시 그립니다.
 * 관리 화면은 상품을 브라우저의 Mock API에서 받아 그리므로, 서버 렌더와 hydrate 결과는 이 값에 따라 달라지지 않습니다.
 */
export function useNow(): number {
  return useSyncExternalStore(subscribe, currentMinute, currentMinute);
}
