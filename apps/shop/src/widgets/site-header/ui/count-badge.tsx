/** 아이콘 오른쪽 위의 남색 동그라미 개수. 화면낭독기에는 링크 안의 숨긴 글자로 읽히므로 숨깁니다. */
export function CountBadge({ count }: { count: number }) {
  return (
    <span
      aria-hidden="true"
      className="absolute top-1.5 right-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-navy px-1 text-[0.625rem] leading-none text-white tabular-nums"
    >
      {count}
    </span>
  );
}

/** 머리글 아이콘 링크의 공통 모양: 44px 정사각, 가운데 아이콘 */
export const iconLinkClassName =
  'relative inline-flex size-11 items-center justify-center text-current transition-opacity hover:opacity-70';
