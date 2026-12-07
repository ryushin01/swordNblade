// 'use client': localStorage를 쓰는 저장소라 클라이언트 모듈입니다.
'use client';

// zustand 저장소를 만드는 함수와, 값을 localStorage에 저장·복원하는 미들웨어입니다.
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// 저장값에서 문자열 id만 남기는 검사 함수입니다(찜 목록과 같은 모양이라 함께 씁니다).
import { toValidIds } from '@/entities/wishlist';
// 저장소 키 모음입니다.
import { SITE } from '@/shared/config';
// 오류에 안전한 JSON 저장소입니다.
import { safeJsonStorage } from '@/shared/lib/safe-storage';
// 다른 탭의 변경을 따라가게 하는 함수입니다.
import { syncAcrossTabs } from '@/shared/lib/sync-across-tabs';

// 기억해 둘 최근 본 도검 수입니다.
const MAX_RECENT = 9;

interface RecentState {
  // 최근 본 도검의 id입니다(가장 최근 것이 앞).
  ids: string[];
  // 방금 본 도검을 기록합니다.
  record: (swordId: string) => void;
  // 본 기록을 모두 지웁니다(공용 기기 등).
  clear: () => void;
}

/**
 * 방금 본 도검을 맨 앞으로 옮긴 새 목록을 만듭니다. 이미 있으면 뺀 뒤 앞에 넣고, 최대 개수까지만 남깁니다.
 * 저장소 밖의 순수 함수로 두어 따로 테스트할 수 있습니다.
 */
export const pushRecent = (ids: string[], swordId: string, max = MAX_RECENT): string[] =>
  [swordId, ...ids.filter((id) => id !== swordId)].slice(0, max);

export const useRecentStore = create<RecentState>()(
  persist(
    (set) => ({
      // 처음에는 기록이 없습니다.
      ids: [],
      record: (swordId) => set((state) => ({ ids: pushRecent(state.ids, swordId) })),
      clear: () => set({ ids: [] }),
    }),
    {
      // localStorage에 저장할 키입니다.
      name: SITE.recentStorageKey,
      storage: safeJsonStorage,
      // 서버 렌더와 어긋나지 않게 마운트 뒤에 불러옵니다.
      skipHydration: true,
      // 저장값이 깨져 있어도 문자열 배열만 받습니다.
      merge: (persisted, current) => ({ ...current, ids: toValidIds((persisted as { ids?: unknown })?.ids) }),
    },
  ),
);

// 다른 탭에서 본 도검도 이 탭의 기록에 반영합니다.
syncAcrossTabs(useRecentStore, SITE.recentStorageKey);
