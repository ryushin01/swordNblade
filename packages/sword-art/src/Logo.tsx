// useId: 컴포넌트마다 겹치지 않는 id를 만들어 주는 React 훅입니다. 서버와 브라우저에서 같은 값이 나옵니다.
import { useId } from 'react';

// 로고 컴포넌트가 받는 속성입니다.
export interface BladeMarkProps {
  className?: string;
  // 있으면 이름이 있는 이미지로, 없으면 장식으로 다룹니다.
  label?: string;
}

/**
 * sword & blade 칼날 엠블럼입니다.
 * 가는 양날 칼날이 원을 위에서 아래로 꿰뚫고, 칼날의 홈이 선으로 새겨져 있습니다.
 */
export function BladeMark({ className, label }: BladeMarkProps) {
  // SVG 안의 id(clipPath)는 문서 전체에서 겹치면 안 됩니다. 로고가 한 화면에 여러 번 나와도 겹치지 않게 useId로 만듭니다.
  const rawId = useId();
  // useId 값에는 ':' 같은 기호가 들어 있어 url(#…)에 쓸 수 있게 글자·숫자만 남깁니다.
  const clip = `mark${rawId.replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <svg
      // viewBox는 그림의 좌표 범위입니다(가로·세로 64). 실제 크기는 className의 CSS가 정합니다.
      viewBox="0 0 64 64"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      // 접근성: 이름(label)이 있으면 그림으로 읽히게 하고, 없으면 스크린 리더가 건너뛰게 숨깁니다.
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true, focusable: false })}
    >
      {/* defs에는 화면에 바로 그리지 않고 "이름을 붙여 두고 나중에 쓰는" 정의를 둡니다. */}
      <defs>
        {/* clipPath: 이 사각형 밖으로 나간 부분을 잘라 냅니다. */}
        <clipPath id={clip}>
          <rect x="0" y="0" width="64" height="64" />
        </clipPath>
      </defs>
      {/* currentColor는 "글자 색을 따른다"는 뜻입니다. 로고가 놓인 곳의 글자 색으로 그려집니다. */}
      <g clipPath={`url(#${clip})`} fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* 원입니다. */}
        <circle cx="32" cy="34" r="20" strokeWidth="1.4" />
        {/* 칼날: 가늘고 긴 칼날이 길게 좁아지며 뾰족한 칼끝으로 끝납니다. d의 M은 "이동", L은 "선 긋기", Z는 "닫기"입니다. */}
        <path d="M32 1.5 L34.3 15 L33.6 45 L30.4 45 L29.7 15 Z" fill="currentColor" stroke="none" />
        {/* 칼날 가운데의 홈입니다. CSS 변수(--mark-groove)로 색을 바꿀 수 있고, 없으면 흰색입니다. */}
        <path d="M32 14 L32 42.5" stroke="var(--mark-groove, #ffffff)" strokeWidth="0.7" opacity="0.75" />
        {/* 코등이: 끝이 둥근 곧은 가로대입니다. H는 "가로로 선 긋기"입니다. */}
        <path d="M25 46.2 H39" strokeWidth="2" />
        <circle cx="24.2" cy="46.2" r="1.4" fill="currentColor" stroke="none" />
        <circle cx="39.8" cy="46.2" r="1.4" fill="currentColor" stroke="none" />
        {/* 손잡이와 끝장식입니다. */}
        <path d="M32 48.8 L32 58.6" strokeWidth="2.6" />
        <path d="M30.2 60.6 L32 58.8 L33.8 60.6 L32 62.4 Z" fill="currentColor" stroke="none" />
      </g>
    </svg>
  );
}
