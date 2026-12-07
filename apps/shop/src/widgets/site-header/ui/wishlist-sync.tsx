// 'use client': 저장소와 API를 다루는 브라우저 전용 코드입니다.
'use client';

// useEffect: 그린 뒤 실행하는 훅, useRef: 다시 그려도 유지되고 바꿔도 다시 그리지 않는 상자입니다.
import { useEffect, useRef } from 'react';

// 회원 정보·세션 불러오기·세션 저장소입니다.
import { useMe, useSessionHydrated, useSessionStore } from '@/entities/session';
// 찜 불러오기·찜 저장소입니다.
import { useWishlistHydrated, useWishlistStore } from '@/entities/wishlist';
// API 클라이언트입니다.
import { api } from '@/shared/api';

// 찜 목록을 계정에 저장합니다.
const saveWishlist = (ids: string[]) => api.saveWishlist(ids);

/**
 * 로그인하면 이 브라우저의 찜과 계정의 찜을 합치고, 그 뒤로 바뀌는 찜을 계정에 저장합니다.
 * 로그아웃하면 같은 기기의 다음 사람에게 보이지 않게 이 브라우저의 찜을 비웁니다.
 * 화면에는 아무것도 그리지 않는(null) "동작 전용" 컴포넌트입니다. 머리글에 한 번 놓여 모든 화면에서 동작합니다.
 */
export function WishlistSync() {
  // 찜 저장값을 불러왔는지입니다.
  const wishlistReady = useWishlistHydrated();
  // 세션 저장값을 불러왔는지입니다.
  const sessionReady = useSessionHydrated();
  // 로그인 토큰입니다.
  const token = useSessionStore((state) => state.token);
  // 로그인한 회원의 id입니다. 없으면 null입니다.
  const userId = useMe().data?.id ?? null;
  // 이미 합치기를 끝낸 회원의 id입니다. 같은 회원으로 두 번 합치지 않으려고 기억합니다.
  const syncedUser = useRef<string | null>(null);
  // 동기화가 실패했어도 로그아웃할 때 비우도록, 로그인한 회원을 본 적이 있는지 따로 기억합니다.
  const seenUser = useRef(false);

  // 회원 id가 생기면 "본 적 있음"으로 표시합니다. ref는 렌더 중에 바꾸면 안 되므로 effect 안에서 바꿉니다.
  useEffect(() => {
    if (userId) seenUser.current = true;
  }, [userId]);

  // 로그인 직후 한 번: 계정의 찜과 이 브라우저의 찜을 합칩니다.
  useEffect(() => {
    // 찜을 아직 안 불러왔거나, 로그인 전이거나, 이미 합친 회원이면 건너뜁니다.
    if (!wishlistReady || !userId || syncedUser.current === userId) return;
    // 응답이 오기 전에 회원이 바뀌거나 컴포넌트가 사라졌는지 표시하는 깃발입니다.
    let stale = false;
    // 계정에 저장된 찜을 받습니다.
    void api
      .getWishlist()
      .then(async (remote) => {
        // 이미 낡은 요청이면 결과를 버립니다(늦게 온 응답이 새 상태를 덮어쓰지 않게).
        if (stale) return;
        // 둘을 합치고 Set으로 중복을 없앱니다. 계정의 찜이 앞에 옵니다.
        const merged = [...new Set([...remote, ...useWishlistStore.getState().ids])];
        // 합친 목록을 이 브라우저에 반영합니다. 훅 밖에서는 getState()로 저장소를 직접 다룹니다.
        useWishlistStore.getState().setIds(merged);
        // 브라우저에만 있던 찜이 있었으면(개수가 늘었으면) 계정에도 저장합니다.
        if (merged.length !== remote.length) await saveWishlist(merged);
        // 이 회원은 합치기를 끝냈다고 기억합니다.
        syncedUser.current = userId;
      })
      // 합치지 못했으면 다음에 다시 시도하고, 찜은 이 브라우저에 그대로 둡니다.
      .catch(() => undefined);
    // 정리 함수: 의존성이 바뀌거나 컴포넌트가 사라지면 진행 중이던 요청을 낡았다고 표시합니다.
    return () => {
      stale = true;
    };
  }, [wishlistReady, userId]);

  // 합친 뒤로는 찜이 바뀔 때마다 계정에 저장합니다. subscribe는 저장소가 바뀔 때마다 (새 상태, 이전 상태)로 불립니다.
  // subscribe가 돌려주는 "구독 해제 함수"를 그대로 effect의 정리 함수로 씁니다.
  useEffect(
    () =>
      useWishlistStore.subscribe((state, previous) => {
        // 합치기를 끝낸 회원이 있고 목록이 실제로 바뀌었을 때만 저장합니다. 실패는 조용히 넘깁니다(다음 변경 때 다시 저장).
        if (syncedUser.current && state.ids !== previous.ids) void saveWishlist(state.ids).catch(() => undefined);
      }),
    // 빈 배열: 마운트할 때 한 번만 구독합니다.
    [],
  );

  // 로그아웃하면 이 브라우저의 찜을 비웁니다.
  useEffect(() => {
    // 세션을 불러오기 전이거나, 로그인 중이거나, 로그인한 적이 없으면(비회원의 찜) 그대로 둡니다.
    if (!sessionReady || token || !seenUser.current) return;
    // 다음 로그인을 위해 기억을 지웁니다.
    seenUser.current = false;
    syncedUser.current = null;
    // 찜을 비웁니다.
    useWishlistStore.getState().setIds([]);
  }, [sessionReady, token]);

  // 그릴 것이 없습니다.
  return null;
}
