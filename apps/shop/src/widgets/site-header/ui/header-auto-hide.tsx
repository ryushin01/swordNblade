'use client';

import { useEffect } from 'react';

/**
 * 아래로 스크롤하면 머리글을 위로 숨기고, 위로 조금이라도 올리면 다시 보입니다.
 * 머리글 안에 초점이 있으면 CSS(:focus-within)가 숨기지 않으므로 키보드 사용자는 늘 머리글을 봅니다.
 * 동작 줄이기를 켜면 숨기지 않습니다(움직임 대신 늘 고정).
 */
export function HeaderAutoHide({ targetId }: { targetId: string }) {
  useEffect(() => {
    const header = document.getElementById(targetId);
    if (!header || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 4) return;
      header.toggleAttribute('data-hidden', y > last && y > header.offsetHeight * 2);
      last = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [targetId]);
  return null;
}
