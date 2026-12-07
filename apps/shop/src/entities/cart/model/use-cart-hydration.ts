// 'use client': 훅이라 클라이언트 모듈입니다.
'use client';

// persist 저장소를 마운트 뒤에 불러오는 공통 훅입니다.
import { useStoreHydrated } from '@/shared/lib/use-store-hydrated';

// 장바구니 저장소입니다.
import { useCartStore } from './store';

/**
 * 서버 렌더와 어긋나지 않도록, 마운트 뒤에 저장된 장바구니를 불러오고 불러왔는지(true/false)를 알려 줍니다.
 * 화면은 false인 동안 "불러오는 중"을 보여 줍니다.
 */
export const useCartHydrated = (): boolean => useStoreHydrated(useCartStore);
