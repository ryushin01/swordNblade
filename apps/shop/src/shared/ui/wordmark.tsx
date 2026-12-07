// 클래스 이름을 합치는 도우미입니다.
import { cn } from '@/shared/lib/utils';

/**
 * 두 줄 글자 로고입니다: 가늘고 넓게 띄운 SWORD & BLADE 아래 작은 ARMOURY.
 * 링크 안에 넣으면 글자가 링크 이름이 됩니다. 색은 부모 글자색(currentColor)을 따릅니다.
 */
export function Wordmark({ className }: { className?: string }) {
  return (
    // lang="en": 한국어 화면에서도 화면 낭독기가 이 부분을 영어 발음으로 읽게 합니다.
    <span lang="en" className={cn('inline-grid justify-items-center leading-none whitespace-nowrap', className)}>
      {/* 윗줄입니다. CSS(uppercase)로 대문자로 보이게 하므로 원문은 보통 표기로 둡니다. */}
      <span className="text-[0.9375rem] font-light tracking-[0.08em] uppercase sm:text-[1.625rem]">
        {/* &amp;는 JSX에서 & 글자를 적는 방법입니다. */}
        Sword &amp; Blade
      </span>
      {/* 아랫줄입니다. */}
      <span className="mt-1 text-[0.625rem] tracking-[0.14em] uppercase sm:mt-1.5 sm:text-[0.8125rem]">Armoury</span>
    </span>
  );
}
