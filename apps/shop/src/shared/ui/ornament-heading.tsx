// 클래스 이름을 합치는 도우미입니다.
import { cn } from '@/shared/lib/utils';

// ElementType: 'h2' 같은 태그 이름이나 컴포넌트의 타입입니다.
import type { ElementType, ReactNode } from 'react';

/**
 * 구역의 작은 제목입니다. 위에 가는 선을 두고 왼쪽에 작은 대문자로 적습니다(이름은 예전 그대로).
 */
export function OrnamentHeading({
  // `as` prop으로 받은 태그를 Tag라는 이름으로 씁니다. 기본은 h2입니다.
  // 모양은 같아도 문서 구조에 맞는 제목 단계(h2·h3)를 쓰는 쪽이 고를 수 있습니다.
  as: Tag = 'h2',
  children,
  className,
  id,
}: {
  as?: ElementType;
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    // 변수에 담긴 태그도 대문자로 시작하면 JSX에서 요소처럼 쓸 수 있습니다.
    <Tag
      id={id}
      className={cn('border-t border-line pt-4 text-[0.8125rem] font-medium text-ink small-caps', className)}
    >
      {children}
    </Tag>
  );
}
