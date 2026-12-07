// 'use client': 타이머와 브라우저 시계를 쓰는 훅입니다.
'use client';

// React 바깥의 값(시계)을 읽는 훅입니다.
import { useSyncExternalStore } from 'react';

// 1분(밀리초)입니다.
const MINUTE = 60_000;

// 초 아래를 버려 "그 분의 0초"로 맞춥니다. 같은 분 안에서는 같은 값이라 화면을 다시 그리지 않습니다.
const toMinute = (time: number) => time - (time % MINUTE);

// 분이 바뀔 때마다 알려 줍니다. 다음 분의 0초에 맞춰 타이머를 걸고, 울리면 다시 겁니다.
function subscribe(onChange: () => void) {
  let timer: ReturnType<typeof setTimeout>;
  const schedule = () => {
    timer = setTimeout(
      () => {
        onChange();
        schedule();
      },
      // 다음 분까지 남은 시간입니다.
      MINUTE - (Date.now() % MINUTE),
    );
  };
  schedule();
  // 화면에서 사라지면 타이머를 멈춥니다.
  return () => clearTimeout(timer);
}

// 브라우저 시계의 지금(분 단위)입니다.
const clientNow = () => toMinute(Date.now());

/**
 * 분 단위의 '지금'(밀리초)을 줍니다. 분이 바뀌면 화면을 다시 그려, 자정에 시작·종료하는 할인이 새로고침 없이 바뀝니다.
 *
 * serverNow를 주면 서버가 그린 HTML과 hydrate 첫 렌더에서 그 값을 써 둘이 어긋나지 않게 합니다(쇼핑몰: 요청 시각).
 * 주지 않으면 서버에서도 그때의 시계를 씁니다(어드민: 로그인 뒤에만 그리는 화면).
 */
export function useMinuteNow(serverNow?: number): number {
  return useSyncExternalStore(subscribe, clientNow, () =>
    serverNow === undefined ? clientNow() : toMinute(serverNow),
  );
}
