// 'use client': localStorage를 쓰는 저장소라 클라이언트 모듈입니다.
'use client';

// zustand 저장소를 만드는 함수입니다.
import { create } from 'zustand';
// 값을 localStorage에 저장·복원하는 미들웨어입니다.
import { persist } from 'zustand/middleware';

// API 클라이언트에 토큰을 알려 주는 함수입니다.
import { setApiAuthToken } from '@/shared/api';
// 저장소 키 모음입니다.
import { SITE } from '@/shared/config';
// 오류에 안전한 JSON 저장소입니다.
import { safeJsonStorage } from '@/shared/lib/safe-storage';
// 다른 탭의 변경을 따라가게 하는 함수입니다.
import { syncAcrossTabs } from '@/shared/lib/sync-across-tabs';

// 세션 저장소의 모양입니다.
interface SessionState {
  // 로그인 토큰입니다. null이면 로그아웃 상태입니다.
  token: string | null;
  // 토큰을 바꿉니다(로그인: 문자열, 로그아웃: null).
  setToken: (token: string | null) => void;
}

export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      // 처음에는 로그아웃 상태입니다.
      token: null,
      setToken: (token) => {
        // 토큰이 바뀌면 API 클라이언트에도 바로 알려, 다음 요청부터 Authorization 헤더에 붙게 합니다.
        setApiAuthToken(token);
        // 그다음 저장소의 값을 바꿉니다(화면이 다시 그려집니다).
        set({ token });
      },
    }),
    {
      // localStorage에 저장할 키입니다.
      name: SITE.sessionStorageKey,
      storage: safeJsonStorage,
      // 서버 렌더와 어긋나지 않게 마운트 뒤에 불러옵니다(useSessionHydrated).
      skipHydration: true,
      // 저장값이 없거나(다른 탭이 저장소를 비움) 모양이 맞지 않으면 로그아웃 상태로 봅니다.
      // 기본 merge는 지금 상태를 그대로 두어, 다른 탭이 저장소를 비워도 이 탭의 토큰이 남았습니다.
      merge: (persisted, current) => {
        // 저장값에서 token만 꺼냅니다. 무엇이 들어 있을지 모르므로 unknown으로 봅니다.
        const token = (persisted as { token?: unknown } | undefined)?.token;
        // 비어 있지 않은 문자열일 때만 토큰으로 인정합니다.
        return { ...current, token: typeof token === 'string' && token ? token : null };
      },
      // 저장된 토큰을 되살리면 API 요청에도 붙도록 알려 줍니다. (바깥 함수는 불러오기 전에, 안쪽 함수는 불러온 뒤에 실행됩니다.)
      onRehydrateStorage: () => (state) => setApiAuthToken(state?.token ?? null),
    },
  ),
);

// 다른 탭에서 로그인·로그아웃하면 이 탭도 따릅니다(되살린 토큰은 onRehydrateStorage가 API 요청에 붙임).
syncAcrossTabs(useSessionStore, SITE.sessionStorageKey);
