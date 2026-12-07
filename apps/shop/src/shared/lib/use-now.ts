// 'use client': 브라우저 시계와 타이머를 쓰므로 클라이언트 훅입니다.
'use client';

// useSyncExternalStore: React 바깥의 값(여기서는 시계)을 읽고, 바뀌면 다시 그리게 하는 훅입니다.
import { useSyncExternalStore } from 'react';
// next-intl의 useNow는 서버가 요청을 받은 시각을 줍니다. 이름이 겹쳐 useIntlNow로 바꿔 가져옵니다.
import { useNow as useIntlNow } from 'next-intl';

// 1분을 밀리초로 적은 값입니다. 숫자 사이의 `_`는 읽기 쉽게 넣는 구분자입니다.
const MINUTE = 60_000;
// 시각에서 초·밀리초를 버려 "분의 시작"으로 내립니다. 같은 분 안에서는 늘 같은 숫자가 됩니다.
const toMinute = (time: number) => time - (time % MINUTE);

/**
 * 분이 바뀔 때마다 React에 알립니다(useSyncExternalStore의 구독 함수).
 */
function subscribe(onChange: () => void) {
  // 타이머 번호입니다. 해제할 때 필요합니다.
  let timer: ReturnType<typeof setTimeout>;
  // 다음 분의 시작에 맞춰 타이머를 겁니다.
  const schedule = () => {
    timer = setTimeout(
      () => {
        // 분이 바뀌었으니 React에 "값을 다시 읽어라"고 알립니다.
        onChange();
        // 다음 분을 위해 다시 예약합니다.
        schedule();
      },
      // 다음 분까지 남은 시간입니다. setInterval(60초)과 달리 정확히 분이 바뀌는 순간에 맞춥니다.
      MINUTE - (Date.now() % MINUTE),
    );
  };
  // 첫 예약을 겁니다.
  schedule();
  // 컴포넌트가 사라지면 React가 이 함수를 불러 타이머를 지웁니다.
  return () => clearTimeout(timer);
}

// 브라우저 시계의 "지금"(분 단위)입니다.
const clientNow = () => toMinute(Date.now());

/**
 * 할인 기간을 가르는 '지금'(분 단위 ms)입니다.
 * 서버가 그린 HTML과 같게 hydrate하도록 처음에는 서버의 요청 시각(next-intl now)을 쓰고,
 * 그 뒤에는 브라우저 시계로 바꿔 분마다 갱신합니다. 할인이 자정에 시작·끝나도 새로고침 없이 바뀝니다.
 */
export function useNow(): number {
  // 서버가 요청을 받은 시각을 분 단위로 내립니다.
  const serverNow = toMinute(useIntlNow().getTime());
  // 서버 렌더·hydrate 중에는 serverNow를, 그 뒤에는 브라우저 시계(clientNow)를 씁니다.
  // 분 단위 숫자라 같은 분에는 값이 같아서 불필요하게 다시 그리지 않습니다.
  return useSyncExternalStore(subscribe, clientNow, () => serverNow);
}
