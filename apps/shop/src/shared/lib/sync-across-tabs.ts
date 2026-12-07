// 이 함수가 저장소에 요구하는 최소한의 모양입니다. zustand persist 저장소는 이 모양을 갖고 있습니다.
// 필요한 것만 적어 두면 테스트에서 가짜 저장소를 쉽게 만들 수 있습니다.
interface PersistedStore {
  persist: {
    // 저장값을 한 번이라도 불러왔는지 알려 줍니다.
    hasHydrated: () => boolean;
    // 저장값을 다시 불러옵니다.
    rehydrate: () => Promise<void> | void;
  };
}

/**
 * 같은 브라우저의 다른 탭이 저장값(localStorage의 key)을 바꾸면 이 탭의 persist 저장소를 다시 불러옵니다.
 * zustand persist는 다른 탭의 변경을 듣지 않아, 두 탭에서 각각 바꾸면 나중에 저장한 탭이 앞 탭의 변경을 지웠습니다.
 * 아직 불러오기 전(서버 렌더와 맞추는 중)이면 건너뜁니다. 탭 하나에 저장소마다 한 번만 듣습니다.
 * 같은 값으로 저장하면 storage 이벤트가 나지 않으므로 탭끼리 서로를 계속 깨우지 않습니다.
 * 돌려주는 함수를 부르면 듣기를 그만둡니다.
 */
export function syncAcrossTabs(store: PersistedStore, key: string): () => void {
  // 서버에는 window가 없으므로 아무것도 하지 않는 해제 함수만 돌려줍니다.
  if (typeof window === 'undefined') return () => undefined;
  // storage 이벤트는 "다른 탭"이 localStorage를 바꿨을 때만 납니다(내 탭의 변경에는 나지 않습니다).
  const onStorage = (event: StorageEvent) => {
    // key가 null이면 다른 탭이 저장소 전체를 비운 것입니다. 그 경우와 우리 키만 처리합니다.
    if (event.key !== null && event.key !== key) return;
    // 아직 첫 불러오기 전이면 건너뜁니다(곧 불러올 것이므로).
    if (!store.persist.hasHydrated()) return;
    // 바뀐 값을 다시 읽어 이 탭의 상태에 반영합니다.
    void store.persist.rehydrate();
  };
  // 이벤트를 듣기 시작합니다.
  window.addEventListener('storage', onStorage);
  // 해제 함수를 돌려줍니다.
  return () => window.removeEventListener('storage', onStorage);
}
