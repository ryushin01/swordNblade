// 'use client': localStorage를 읽는 훅이라 브라우저에서 실행됩니다.
'use client';

// useEffect: 화면을 그린 뒤 실행하는 훅, useSyncExternalStore: React 바깥 저장소의 값을 읽는 훅입니다.
import { useEffect, useSyncExternalStore } from 'react';

// 이 훅이 저장소에 요구하는 최소한의 모양입니다(zustand persist 저장소가 가진 함수들).
interface PersistedStore {
  persist: {
    // 저장값을 이미 불러왔는지 알려 줍니다.
    hasHydrated: () => boolean;
    // 불러오기가 끝나면 부를 함수를 등록하고, 등록을 푸는 함수를 돌려줍니다.
    onFinishHydration: (listener: () => void) => () => void;
    // 저장값을 불러옵니다.
    rehydrate: () => Promise<void> | void;
  };
}

/**
 * skipHydration으로 만든 persist 저장소를 마운트(화면에 처음 붙음) 뒤에 불러오고, 불러왔는지를 알려 줍니다.
 * 서버 렌더에서는 저장값(localStorage)을 모르므로 항상 false입니다. 서버 HTML과 브라우저 첫 화면이 같아야 hydrate가 어긋나지 않습니다.
 * 쓰는 쪽은 false인 동안 "불러오는 중" 화면을, true가 되면 저장값으로 그린 화면을 보여 줍니다.
 */
export function useStoreHydrated(store: PersistedStore): boolean {
  // (구독, 브라우저 값, 서버 값) 순서입니다. 불러오기가 끝나면 React가 알아서 다시 그립니다.
  const hydrated = useSyncExternalStore(store.persist.onFinishHydration, store.persist.hasHydrated, () => false);
  // 마운트된 뒤에 한 번, 아직 안 불러왔으면 불러옵니다. 여러 컴포넌트가 같은 저장소를 써도 한 번만 불러옵니다.
  useEffect(() => {
    if (!store.persist.hasHydrated()) void store.persist.rehydrate();
  }, [store]);
  // 불러왔는지 여부를 돌려줍니다.
  return hydrated;
}
