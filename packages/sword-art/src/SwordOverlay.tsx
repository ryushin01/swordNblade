// 여러 도검의 윤곽을 한자리에 겹쳐 그립니다. 코등이(칼날 밑동)를 같은 점에 맞춰 길이·너비·휘어짐의 차이가 바로 보입니다.
import { useId } from 'react';

import { bladeOutline, hiltLayout, localBounds, pointsToPath } from './geometry';
import { gripPath, renderParts } from './SwordRelief';

import type { SwordArt } from '@snb/domain';

/** 겹친 그림의 범위(mm)입니다. 0은 코등이, 양수는 칼끝 쪽입니다. 눈금자가 같은 범위를 씁니다. */
export function overlayFrame(arts: SwordArt[]): { start: number; end: number; top: number; bottom: number } {
  const bounds = arts.map(localBounds);
  const pad = 20;
  return {
    start: -Math.max(...bounds.map((b) => b.maxY)) - pad,
    end: Math.max(...bounds.map((b) => -b.minY)) + pad,
    top: Math.min(...bounds.map((b) => b.minX)) - pad,
    bottom: Math.max(...bounds.map((b) => b.maxX)) + pad,
  };
}

export interface SwordOverlayProps {
  /** 겹칠 도검의 그림 값과 윤곽 색입니다. 앞의 것이 아래에 깔립니다. */
  items: Array<{ key: string; art: SwordArt; color: string }>;
  /** 그림 전체의 이름입니다. */
  label: string;
  className?: string;
}

/** 색이 다른 반투명 윤곽을 겹쳐 그립니다. 칼끝이 오른쪽을 봅니다. */
export function SwordOverlay({ items, label, className }: SwordOverlayProps) {
  const base = `snb${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const frame = overlayFrame(items.map((item) => item.art));
  return (
    <svg
      viewBox={`${frame.start} ${frame.top} ${frame.end - frame.start} ${frame.bottom - frame.top}`}
      className={className}
      role="img"
      aria-label={label}
    >
      {items.map(({ key, art, color }, index) => {
        const id = (name: string) => `${base}-${index}-${name}`;
        const layout = hiltLayout(art);
        return (
          <g key={key} style={{ mixBlendMode: 'multiply' }}>
            <defs>
              {/* 부품의 색을 버리고 모양만 남겨 한 가지 색으로 칠합니다. 테두리는 모양을 1.5mm 키운 뒤 안쪽을 빼서 만듭니다. */}
              <filter id={id('flat')} x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
                <feComponentTransfer in="SourceAlpha" result="shape">
                  <feFuncA type="linear" slope={10} />
                </feComponentTransfer>
                <feMorphology in="shape" operator="dilate" radius={1.5} result="wide" />
                <feComposite in="wide" in2="shape" operator="out" result="ring" />
                <feFlood floodColor={color} floodOpacity={0.3} result="tint" />
                <feComposite in="tint" in2="shape" operator="in" result="fill" />
                <feFlood floodColor={color} result="line" />
                <feComposite in="line" in2="ring" operator="in" result="edge" />
                <feMerge>
                  <feMergeNode in="fill" />
                  <feMergeNode in="edge" />
                </feMerge>
              </filter>
              <clipPath id={id('grip')}>
                <path d={gripPath(layout)} />
              </clipPath>
              <clipPath id={id('blade')}>
                <path d={pointsToPath(bladeOutline(art))} />
              </clipPath>
            </defs>
            <g filter={`url(#${id('flat')})`}>
              {/* 칼끝이 위인 좌표를 시계 방향으로 돌려 오른쪽으로 눕힙니다. */}
              <g transform="rotate(90)">{renderParts(art, layout, 'pigment', id)}</g>
            </g>
          </g>
        );
      })}
    </svg>
  );
}
