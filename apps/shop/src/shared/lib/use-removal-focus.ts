// 'use client': DOM 초점을 다루므로 클라이언트 훅입니다.
'use client';

// RefObject: ref의 타입, useEffect: 그린 뒤에 실행하는 훅, useRef: 다시 그려도 유지되는 상자를 만드는 훅입니다.
import { type RefObject, useEffect, useRef } from 'react';

/**
 * 목록 항목 안의 지우기 버튼에 붙이는 표시(data 속성)입니다. 다음·앞 항목의 같은 버튼을 찾을 때 씁니다.
 */
export const REMOVE_CONTROL_ATTRIBUTE = 'data-remove-control';

/**
 * 목록에서 항목을 지울 때 초점을 잃지 않게 합니다(KWCAG 6.1.2).
 * 지우기 버튼이 화면에서 사라지면 초점이 문서 처음(body)으로 가서, 키보드·화면 낭독기 사용자가 위치를 잃습니다.
 * - 지우기 전에 다음 항목(없으면 앞 항목)의 지우기 버튼으로 초점을 옮깁니다. 그 버튼은 지운 뒤에도 같은 요소로 남습니다.
 * - 마지막 항목을 지우면 목록 대신 그려지는 빈 목록 안내(fallbackRef, tabIndex=-1)로 옮깁니다.
 * 항목은 li 또는 tr이고, 지우기 버튼에는 REMOVE_CONTROL_ATTRIBUTE를 붙입니다.
 * <T>는 제네릭입니다. 빈 목록 안내가 <p>면 HTMLParagraphElement처럼 쓰는 쪽이 요소 타입을 정합니다.
 */
export function useRemovalFocus<T extends HTMLElement>(): {
  fallbackRef: RefObject<T | null>;
  beforeRemove: (button: HTMLElement) => void;
} {
  // 빈 목록 안내 요소를 가리킬 ref입니다. React 19에서는 `<p ref={fallbackRef}>`처럼 ref를 일반 prop으로 넘깁니다.
  const fallbackRef = useRef<T>(null);
  // "빈 목록 안내로 초점을 옮겨야 한다"는 표시입니다. 화면에 보이는 값이 아니라서 state가 아닌 ref에 둡니다(바꿔도 다시 그리지 않음).
  const pending = useRef(false);

  // 빈 목록 안내는 지운 뒤의 렌더에서야 생기므로, 그려진 다음에 초점을 옮깁니다.
  // 의존성 배열이 없어 렌더할 때마다 실행되지만, 첫 줄에서 대부분 바로 끝나므로 비용이 없습니다.
  useEffect(() => {
    // 옮길 일이 없거나 안내 요소가 아직 없으면 끝냅니다.
    if (!pending.current || !fallbackRef.current) return;
    // 한 번만 옮기도록 표시를 내립니다.
    pending.current = false;
    // 빈 목록 안내로 초점을 옮깁니다.
    fallbackRef.current.focus();
  });

  // 지우기 버튼의 onClick에서, 항목을 지우기 "직전"에 부르는 함수입니다.
  const beforeRemove = (button: HTMLElement) => {
    // 버튼이 들어 있는 항목(li 또는 tr)을 찾습니다. closest는 자신부터 부모 쪽으로 올라가며 찾습니다.
    const item = button.closest('li, tr');
    // 다음 항목이 있으면 다음, 없으면 앞 항목을 고릅니다.
    const sibling = item?.nextElementSibling ?? item?.previousElementSibling;
    // 그 항목 안의 지우기 버튼을 찾습니다.
    const target = sibling?.querySelector<HTMLElement>(`[${REMOVE_CONTROL_ATTRIBUTE}]`);
    // 찾았으면 지금 바로 초점을 옮깁니다.
    if (target) target.focus();
    // 남는 항목이 없으면, 다음 렌더에서 빈 목록 안내로 옮기도록 표시해 둡니다.
    else pending.current = true;
  };

  // 쓰는 쪽이 빈 목록 안내에 붙일 ref와, 지우기 전에 부를 함수를 돌려줍니다.
  return { fallbackRef, beforeRemove };
}
