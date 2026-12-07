// 'use client': localStorage를 쓰는 저장소라 클라이언트 모듈입니다.
'use client';

// zustand 저장소를 만드는 함수입니다.
import { create } from 'zustand';
// 값을 localStorage에 저장·복원하는 미들웨어입니다.
import { persist } from 'zustand/middleware';

// 저장소 키 모음입니다.
import { SITE } from '@/shared/config';
// 오류에 안전한 JSON 저장소입니다.
import { safeJsonStorage } from '@/shared/lib/safe-storage';
// 다른 탭의 변경을 따라가게 하는 함수입니다.
import { syncAcrossTabs } from '@/shared/lib/sync-across-tabs';

// 찜 저장소의 모양입니다.
interface WishlistState {
  // 찜한 도검의 id 목록입니다(찜한 순서).
  ids: string[];
  // 찜하기/빼기를 번갈아 합니다.
  toggle: (swordId: string) => void;
  // 목록을 통째로 바꿉니다(로그인 뒤 계정의 찜과 합칠 때).
  setIds: (ids: string[]) => void;
}

/**
 * 저장값에서 문자열 id만 남깁니다. 배열이 아니면 빈 목록입니다.
 */
export const toValidIds = (value: unknown): string[] =>
  // `(id): id is string`은 타입 가드입니다. filter 결과가 string[]임을 TypeScript에 알려 줍니다.
  Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : [];

export const useWishlistStore = create<WishlistState>()(
  persist(
    (set) => ({
      // 처음에는 빈 목록입니다.
      ids: [],
      setIds: (ids) => set({ ids }),
      // 이미 있으면 빼고, 없으면 끝에 더합니다. 원래 배열을 고치지 않고 새 배열을 만듭니다.
      toggle: (swordId) =>
        set((state) => ({
          ids: state.ids.includes(swordId) ? state.ids.filter((id) => id !== swordId) : [...state.ids, swordId],
        })),
    }),
    {
      // localStorage에 저장할 키입니다.
      name: SITE.wishlistStorageKey,
      storage: safeJsonStorage,
      // 서버 렌더와 어긋나지 않게 마운트 뒤에 불러옵니다(useWishlistHydrated).
      skipHydration: true,
      // 저장값이 깨져 있어도 머리글(모든 화면)이 멈추지 않게 문자열 배열만 받습니다.
      merge: (persisted, current) => {
        const ids = (persisted as { ids?: unknown } | undefined)?.ids;
        return { ...current, ids: toValidIds(ids) };
      },
    },
  ),
);

// 다른 탭에서 찜을 바꾸면 이 탭도 다시 불러옵니다.
syncAcrossTabs(useWishlistStore, SITE.wishlistStorageKey);
