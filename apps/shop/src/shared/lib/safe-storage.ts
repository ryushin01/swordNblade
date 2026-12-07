// createJSONStorage: 문자열 저장소를 "객체를 JSON으로 넣고 꺼내는 저장소"로 감싸 주는 zustand 도우미입니다.
// StateStorage: getItem·setItem·removeItem 세 함수를 가진 저장소의 타입입니다.
import { createJSONStorage, type StateStorage } from 'zustand/middleware';

// localStorage를 못 쓸 때 대신 쓰는 메모리 저장소입니다. 탭을 닫으면 사라집니다.
const memoryStorage = (): StateStorage => {
  // Map에 키-값을 담습니다.
  const memory = new Map<string, string>();
  return {
    // 없는 키는 localStorage처럼 null을 돌려줍니다.
    getItem: (key) => memory.get(key) ?? null,
    // `void`는 "결과값을 쓰지 않는다"는 표시입니다. Map.set이 돌려주는 값을 버립니다.
    setItem: (key, value) => void memory.set(key, value),
    removeItem: (key) => void memory.delete(key),
  };
};

/**
 * zustand persist용 저장소입니다. localStorage를 쓸 수 없으면(사생활 보호 모드 등) 메모리에만 둡니다.
 * 저장값이 JSON으로 깨져 있으면 지우고 없는 것으로 봅니다.
 * 읽다가 오류가 나면 hydration(저장값 불러오기)이 끝나지 않아 화면이 로딩에 머물기 때문에, 모든 오류를 여기서 삼킵니다.
 */
export const safeJsonStorage = createJSONStorage(() => {
  // 실제로 쓸 저장소입니다. 아래 검사 결과에 따라 localStorage 또는 메모리가 됩니다.
  let storage: StateStorage;
  try {
    // 써 보고 지워 보는 것이 "쓸 수 있는지" 확인하는 가장 확실한 방법입니다.
    const probe = '__snb_probe__';
    window.localStorage.setItem(probe, probe);
    window.localStorage.removeItem(probe);
    // 통과했으면 localStorage를 씁니다.
    storage = window.localStorage;
  } catch {
    // 예외가 나면(차단·용량 0) 메모리 저장소로 바꿉니다.
    storage = memoryStorage();
  }
  // 처음에 쓸 수 있었어도 나중에 용량 초과 등으로 실패할 수 있으므로, 세 동작 모두 실패해도 화면이 멈추지 않게 감쌉니다.
  return {
    getItem: (key) => {
      // 읽은 원문(문자열)입니다.
      let raw: string | null;
      try {
        // 읽기 자체가 막혀 있으면 예외가 납니다.
        raw = storage.getItem(key) as string | null;
      } catch {
        // 읽지 못하면 "저장값 없음"으로 봅니다.
        return null;
      }
      // 저장한 적이 없으면 그대로 null입니다.
      if (raw === null) return null;
      try {
        // JSON으로 해석되는지만 확인합니다. 실제 해석은 createJSONStorage가 합니다.
        JSON.parse(raw);
        return raw;
      } catch {
        // 깨진 값은 지워서 다음에 또 걸리지 않게 합니다.
        try {
          void storage.removeItem(key);
        } catch {
          // 지우지 못해도 없는 것으로 봅니다.
        }
        // 깨진 값은 없는 것으로 봅니다.
        return null;
      }
    },
    setItem: (key, value) => {
      try {
        // 저장을 시도합니다.
        void storage.setItem(key, value);
      } catch {
        // 저장하지 못하면(용량 초과 등) 이번 탭의 메모리 상태만 유지합니다.
      }
    },
    removeItem: (key) => {
      try {
        // 지우기를 시도합니다.
        void storage.removeItem(key);
      } catch {
        // 지우지 못해도 화면 동작은 이어 갑니다.
      }
    },
  };
});
