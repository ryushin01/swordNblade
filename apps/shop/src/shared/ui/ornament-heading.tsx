import { cn } from '@/shared/lib/utils';

import type { ElementType, ReactNode } from 'react';

/** 구역 작은 제목: 위에 가는 선을 두고 왼쪽에 대문자로 적습니다(예전 이름 그대로). */
export function OrnamentHeading({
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
    <Tag
      id={id}
      className={cn('border-t border-line pt-4 text-[0.8125rem] font-medium text-ink small-caps', className)}
    >
      {children}
    </Tag>
  );
}
