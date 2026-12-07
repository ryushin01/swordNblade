// 타입만 가져옵니다.
import type { ReactNode } from 'react';

/**
 * 가로로 넘치는 표를 감쌉니다. 키보드로도 스크롤할 수 있게 초점을 받고(tabIndex={0}) 이름을 가집니다.
 */
export function ScrollRegion({ label, children }: { label: string; children: ReactNode }) {
  return (
    // role="region"과 aria-label로 화면 낭독기에 "무엇의 영역"인지 알립니다.
    <div role="region" aria-label={label} tabIndex={0} className="scroll-region">
      {children}
    </div>
  );
}
