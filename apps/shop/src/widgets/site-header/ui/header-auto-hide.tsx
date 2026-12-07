// 'use client': 스크롤 이벤트를 듣는 브라우저 전용 코드입니다.
'use client';

// 화면을 그린 뒤 실행하는 훅입니다. 이벤트 듣기 같은 "바깥 세계와의 연결"에 씁니다.
import { useEffect } from 'react';

/**
 * 아래로 스크롤하면 머리글을 위로 숨기고, 위로 조금이라도 올리면 다시 보입니다.
 * 머리글 안에 초점이 있으면 CSS(:focus-within)가 숨기지 않으므로 키보드 사용자는 늘 머리글을 봅니다.
 * 동작 줄이기(prefers-reduced-motion)를 켜면 숨기지 않습니다(움직임 대신 늘 고정).
 * 화면에는 아무것도 그리지 않고(null) 동작만 붙이는 컴포넌트입니다. 덕분에 머리글 본체는 서버 컴포넌트로 남습니다.
 */
export function HeaderAutoHide({ targetId }: { targetId: string }) {
  useEffect(() => {
    // 숨길 머리글 요소를 id로 찾습니다.
    const header = document.getElementById(targetId);
    // 머리글이 없거나 동작 줄이기가 켜져 있으면 아무것도 하지 않습니다.
    if (!header || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // 직전 스크롤 위치입니다. state가 아닌 보통 변수라 바뀌어도 다시 그리지 않습니다(스크롤마다 렌더하면 느려집니다).
    let last = window.scrollY;
    const onScroll = () => {
      // 지금 스크롤 위치입니다.
      const y = window.scrollY;
      // 4px보다 적게 움직였으면 무시합니다(손떨림·관성 스크롤의 잔떨림).
      if (Math.abs(y - last) < 4) return;
      // 아래로 내려가는 중이고 머리글 높이의 두 배보다 더 내려왔으면 data-hidden 속성을 붙입니다. 실제로 숨기는 것은 CSS입니다.
      // toggleAttribute(이름, 조건): 조건이 참이면 붙이고 거짓이면 뗍니다.
      header.toggleAttribute('data-hidden', y > last && y > header.offsetHeight * 2);
      // 다음 비교를 위해 위치를 기억합니다.
      last = y;
    };
    // passive: true는 "이 핸들러는 스크롤을 막지 않는다"는 약속입니다. 브라우저가 기다리지 않고 부드럽게 스크롤합니다.
    window.addEventListener('scroll', onScroll, { passive: true });
    // 정리 함수: 컴포넌트가 사라지면 이벤트 듣기를 풉니다. 풀지 않으면 메모리가 샙니다.
    return () => window.removeEventListener('scroll', onScroll);
    // targetId가 바뀔 때만 다시 연결합니다.
  }, [targetId]);
  // 그릴 것이 없습니다.
  return null;
}
