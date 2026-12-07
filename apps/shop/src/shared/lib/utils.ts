// clsx: 조건에 따라 클래스 이름을 합쳐 주는 도구입니다. 예: clsx('a', false && 'b') → 'a'.
import { type ClassValue, clsx } from 'clsx';
// twMerge: 겹치는 Tailwind 클래스를 정리합니다. 예: 'px-2 px-4' → 'px-4'(뒤가 이김).
import { twMerge } from 'tailwind-merge';

/**
 * 클래스 이름을 합치는 도우미입니다(shadcn/ui 관례).
 * 예: cn('px-2', isActive && 'bg-ink', className) — 거짓인 값은 빠지고, 겹치면 뒤에 쓴 클래스가 이깁니다.
 */
export function cn(...inputs: ClassValue[]) {
  // 먼저 clsx로 합치고, twMerge로 충돌을 정리합니다.
  return twMerge(clsx(inputs));
}
