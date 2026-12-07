// 'use client': 저장소는 브라우저 저장소(localStorage)를 쓰므로 클라이언트 모듈입니다.
'use client';

// create: zustand 저장소를 만드는 함수입니다. zustand는 "컴포넌트 밖에 두는 전역 상태"를 다루는 가벼운 라이브러리입니다.
import { create } from 'zustand';
// persist: 저장소의 값을 localStorage에 자동으로 저장하고 되살리는 미들웨어입니다.
import { persist } from 'zustand/middleware';

// 배송 가능한 국가 코드 목록과 주문 최대 수량입니다(도메인 패키지).
import { DESTINATION_CODES, MAX_ORDER_QUANTITY } from '@snb/domain';

// 저장소 키 모음입니다.
import { SITE } from '@/shared/config';
// 오류에 안전한 JSON 저장소입니다.
import { safeJsonStorage } from '@/shared/lib/safe-storage';
// 다른 탭의 변경을 따라가게 하는 함수입니다.
import { syncAcrossTabs } from '@/shared/lib/sync-across-tabs';

// 타입만 가져옵니다. CartLine은 { swordId, quantity } 모양입니다.
import type { CartLine, CountryCode } from '@snb/domain';

// 화면이 쓰기 쉽게 장바구니 쪽 이름으로 다시 내보냅니다.
export const MAX_QUANTITY = MAX_ORDER_QUANTITY;

/**
 * 저장된 배송 국가를 검사합니다. 관세 표에 없는 값(깨진 저장값)이면 지금 값을 둡니다.
 * localStorage는 사용자가 직접 고칠 수도 있는 "외부 입력"이라 unknown으로 받고 모양을 확인합니다.
 */
export const toValidDestination = (value: unknown, fallback: CountryCode): CountryCode =>
  // 문자열이고 목록에 있으면 그 값을, 아니면 fallback을 씁니다.
  typeof value === 'string' && (DESTINATION_CODES as string[]).includes(value) ? (value as CountryCode) : fallback;

// 장바구니 저장소의 모양입니다. 값(lines·destination)과 그 값을 바꾸는 함수들을 함께 둡니다.
interface CartState {
  // 담긴 줄 목록입니다.
  lines: CartLine[];
  // 배송 국가입니다. 관세 계산에 쓰입니다.
  destination: CountryCode;
  // 담기: 이미 있으면 수량을 더합니다.
  add: (swordId: string, quantity?: number) => void;
  // 수량 바꾸기.
  setQuantity: (swordId: string, quantity: number) => void;
  // 한 줄 빼기.
  remove: (swordId: string) => void;
  // 배송 국가 바꾸기.
  setDestination: (destination: CountryCode) => void;
  // 모두 비우기(주문이 끝났을 때).
  clear: () => void;
}

// 수량을 1~MAX_QUANTITY 사이의 정수로 맞춥니다. Math.max로 아래를, Math.min으로 위를 막습니다.
const clamp = (value: number) => Math.min(MAX_QUANTITY, Math.max(1, Math.round(value)));

/**
 * 저장돼 있던 줄 목록을 검사해 쓸 수 있는 줄만 남깁니다.
 */
export function toValidLines(value: unknown): CartLine[] {
  // 배열이 아니면 빈 장바구니로 봅니다.
  if (!Array.isArray(value)) return [];
  // 같은 도검이 여러 줄로 저장돼 있으면(깨진 저장값) 한 줄로 합칩니다. 줄마다 따로 재고를 확인하면 주문 때에야 거절됩니다.
  // Map은 넣은 순서를 기억하므로 처음 담은 순서가 유지됩니다.
  const quantities = new Map<string, number>();
  for (const line of value as Array<Partial<CartLine> | null>) {
    // id가 문자열이 아니거나 수량이 0보다 큰 유한한 숫자가 아니면 그 줄은 버립니다.
    if (typeof line?.swordId !== 'string' || !Number.isFinite(line.quantity) || !(line.quantity! > 0)) continue;
    // 같은 도검이면 수량을 더합니다.
    quantities.set(line.swordId, (quantities.get(line.swordId) ?? 0) + line.quantity!);
  }
  // 저장값이 1~MAX_QUANTITY를 벗어나도 담기·바꾸기와 같은 범위로 맞춥니다.
  return [...quantities].map(([swordId, quantity]) => ({ swordId, quantity: clamp(quantity) }));
}

// create<타입>()( … ): 타입을 먼저 알려 주고 저장소를 만듭니다. 돌려받는 useCartStore는 컴포넌트에서 쓰는 훅입니다.
export const useCartStore = create<CartState>()(
  persist(
    // set은 상태를 바꾸는 함수입니다. 이 함수가 돌려주는 객체가 저장소의 처음 상태와 동작입니다.
    (set) => ({
      // 처음에는 빈 장바구니입니다.
      lines: [],
      // 기본 배송 국가는 한국입니다.
      destination: 'KR',
      add: (swordId, quantity = 1) =>
        // set에 함수를 주면 지금 상태(state)를 받아 다음 상태를 계산합니다.
        set((state) => {
          // 같은 도검이 이미 담겨 있는지 찾습니다.
          const existing = state.lines.find((line) => line.swordId === swordId);
          if (existing) {
            // 있으면 그 줄만 수량을 더한 "새 객체"로 바꿉니다.
            // 상태는 직접 고치지 않고(불변) 새 배열·객체를 만들어야 zustand와 React가 바뀐 것을 알아챕니다.
            return {
              lines: state.lines.map((line) =>
                line.swordId === swordId ? { ...line, quantity: clamp(line.quantity + quantity) } : line,
              ),
            };
          }
          // 없으면 끝에 새 줄을 더합니다.
          return { lines: [...state.lines, { swordId, quantity: clamp(quantity) }] };
        }),
      setQuantity: (swordId, quantity) =>
        // 해당 줄의 수량만 바꿉니다.
        set((state) => ({
          lines: state.lines.map((line) => (line.swordId === swordId ? { ...line, quantity: clamp(quantity) } : line)),
        })),
      // 해당 도검을 뺀 새 배열로 바꿉니다.
      remove: (swordId) => set((state) => ({ lines: state.lines.filter((line) => line.swordId !== swordId) })),
      // { destination }은 { destination: destination }의 줄임 표기입니다.
      setDestination: (destination) => set({ destination }),
      // 줄만 비우고 배송 국가는 그대로 둡니다.
      clear: () => set({ lines: [] }),
    }),
    {
      // localStorage에 저장할 키입니다.
      name: SITE.cartStorageKey,
      // 실패해도 멈추지 않는 저장소를 씁니다.
      storage: safeJsonStorage,
      // 만들자마자 불러오지 않습니다. 서버 렌더와 어긋나지 않게 마운트 뒤에 불러옵니다(useCartHydrated).
      skipHydration: true,
      // merge: 저장돼 있던 값(persisted)을 지금 상태(current)에 합치는 방법입니다.
      // 저장값 형태가 어긋나도 머리글(모든 화면)과 관세를 계산하는 화면이 멈추지 않게 맞는 값만 받습니다.
      merge: (persisted, current) => {
        // 저장값은 믿을 수 없으므로 "있을 수도 없을 수도 있는" 모양으로 봅니다.
        const saved = persisted as Partial<CartState> | undefined;
        return {
          // 동작 함수들은 지금 것을 그대로 두고,
          ...current,
          // 줄 목록과 배송 국가만 검사한 값으로 바꿉니다.
          lines: toValidLines(saved?.lines),
          destination: toValidDestination(saved?.destination, current.destination),
        };
      },
    },
  ),
);

// 다른 탭에서 장바구니를 바꾸면 이 탭도 다시 불러옵니다(나중에 저장한 탭이 앞 탭의 상품을 지우지 않게).
syncAcrossTabs(useCartStore, SITE.cartStorageKey);

/**
 * 담긴 상품의 총 개수를 세는 선택자입니다. `useCartStore(selectItemCount)`처럼 쓰면 개수가 바뀔 때만 다시 그립니다.
 */
export const selectItemCount = (state: CartState) => state.lines.reduce((sum, line) => sum + line.quantity, 0);
