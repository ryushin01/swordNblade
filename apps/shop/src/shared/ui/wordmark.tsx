import { cn } from '@/shared/lib/utils';

/**
 * 두 줄 글자 로고: 가늘고 넓게 띄운 SWORD & BLADE 아래 작은 ARMOURY.
 * 링크 안에 넣으면 글자가 링크 이름이 됩니다. 색은 부모 글자색(currentColor)을 따릅니다.
 */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span lang="en" className={cn('inline-grid justify-items-center leading-none whitespace-nowrap', className)}>
      <span className="text-[0.9375rem] font-light tracking-[0.08em] uppercase sm:text-[1.625rem]">
        Sword &amp; Blade
      </span>
      <span className="mt-1 text-[0.625rem] tracking-[0.14em] uppercase sm:mt-1.5 sm:text-[0.8125rem]">Armoury</span>
    </span>
  );
}
