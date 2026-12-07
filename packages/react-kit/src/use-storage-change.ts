// 'use client': window의 이벤트를 듣는 훅입니다.
'use client';

// useEffect: 화면이 그려진 뒤 바깥 세계(이벤트)와 연결합니다. useEffectEvent: effect 안에서 부르되 항상 최신 값을 읽는 함수를 만듭니다.
import { useEffect, useEffectEvent } from 'react';

/**
 * 다른 탭이 localStorage의 key를 바꾸면(또는 저장소를 통째로 비우면) onChange를 부릅니다.
 * `storage` 이벤트는 값을 바꾼 탭이 아닌 "다른 탭"에만 옵니다. 쇼핑몰과 어드민이 Mock 데이터를 함께 쓰므로,
 * 한쪽에서 바꾼 가격·재고를 다른 쪽이 새로고침 없이 다시 받는 데 씁니다.
 */
export function useStorageChange(key: string, onChange: () => void) {
  // onChange가 렌더마다 새 함수여도 리스너를 다시 달지 않게, 최신 것을 읽는 함수로 감쌉니다.
  const handle = useEffectEvent((event: StorageEvent) => {
    // key가 null이면 저장소 전체가 비워진 것입니다(localStorage.clear()).
    if (event.key === key || event.key === null) onChange();
  });
  useEffect(() => {
    const onStorage = (event: StorageEvent) => handle(event);
    window.addEventListener('storage', onStorage);
    // 화면에서 사라질 때 리스너를 뗍니다.
    return () => window.removeEventListener('storage', onStorage);
  }, []);
}
