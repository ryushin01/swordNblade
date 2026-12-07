/**
 * 아이콘 오른쪽 위의 남색 동그라미 개수입니다. 화면 낭독기에는 링크 안의 숨긴 글자로 읽히므로 이 배지는 숨깁니다.
 */
export function CountBadge({ count }: { count: number }) {
  return (
    <span
      // 같은 내용을 두 번 읽지 않게 숨깁니다.
      aria-hidden="true"
      // absolute로 부모(아이콘 링크, relative)의 오른쪽 위에 겹쳐 놓습니다. min-w-4라 두 자리 숫자면 옆으로 늘어납니다.
      className="absolute top-1.5 right-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-navy px-1 text-[0.625rem] leading-none text-white tabular-nums"
    >
      {count}
    </span>
  );
}

/**
 * 머리글 아이콘 링크의 공통 모양입니다: 44px 정사각(size-11), 가운데 아이콘.
 * relative는 배지(absolute)의 기준점이 됩니다.
 */
export const iconLinkClassName =
  'relative inline-flex size-11 items-center justify-center text-current transition-opacity hover:opacity-70';
