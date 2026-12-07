// 저장소 키 모음입니다.
import { SITE } from '@/shared/config';

/**
 * 기억해 둘 주문 키 수입니다. 넘으면 오래된 것부터 지웁니다.
 */
const MAX_KEYS = 30;

// Record<string, string>: 키도 값도 문자열인 객체(주문번호 → 주문 키)입니다.
type OrderKeys = Record<string, string>;

/**
 * 저장된 주문 키 표를 읽습니다. 깨져 있으면 빈 표로 봅니다.
 */
function readKeys(): OrderKeys {
  try {
    // JSON.parse의 결과는 무엇이든 될 수 있으므로 unknown으로 받습니다. 저장값이 없으면 빈 객체 문자열을 해석합니다.
    const parsed: unknown = JSON.parse(localStorage.getItem(SITE.orderKeysStorageKey) ?? '{}');
    // 객체가 아니면(null·숫자·배열) 빈 표로 봅니다.
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    // 값이 문자열인 항목만 남깁니다. entries로 [키, 값] 배열로 풀고, 거른 뒤, fromEntries로 다시 객체로 만듭니다.
    return Object.fromEntries(Object.entries(parsed).filter(([, key]) => typeof key === 'string')) as OrderKeys;
  } catch {
    // JSON이 깨졌거나 저장소를 읽을 수 없으면 빈 표입니다.
    return {};
  }
}

/**
 * 저장소를 쓸 수 없을 때(사생활 보호 모드 등) 새로고침 전까지 쓰는 주문 키입니다.
 */
const memoryKeys = new Map<string, string>();

/**
 * 주문 키를 이 기기에 남깁니다.
 * 주문번호는 날짜+순번이라 짐작하기 쉬워, Mock API는 주문한 기기의 키·주문한 회원·어드민에게만 주문 확인을 엽니다.
 * 저장소를 못 쓰면 새로고침 전까지만 열리고, 다른 기기에서는 비회원 주문 조회(주문번호 + 이메일)로 엽니다.
 */
export function rememberOrderKey(id: string, key: string) {
  try {
    // 같은 주문의 옛 키를 빼고,
    const entries = Object.entries(readKeys()).filter(([orderId]) => orderId !== id);
    // 새 키를 맨 뒤(가장 최근)에 넣습니다.
    entries.push([id, key]);
    // 뒤에서 30개만 남겨 저장합니다. slice(-30)은 "끝에서 30개"입니다.
    localStorage.setItem(SITE.orderKeysStorageKey, JSON.stringify(Object.fromEntries(entries.slice(-MAX_KEYS))));
    // 저장에 성공했으니 메모리의 키는 지웁니다.
    memoryKeys.delete(id);
  } catch {
    // 저장하지 못해도 주문은 끝났습니다. 비회원 주문 조회 뒤 주문 확인을 열 수 있게 메모리에 둡니다.
    memoryKeys.set(id, key);
  }
}

/**
 * 주문번호로 주문 키를 찾습니다.
 * 메모리의 키가 저장소의 키보다 새것이므로 먼저 봅니다(저장소는 읽히지만 쓰기만 실패한 경우).
 */
export const orderKeyFor = (id: string): string | undefined => memoryKeys.get(id) ?? readKeys()[id];
