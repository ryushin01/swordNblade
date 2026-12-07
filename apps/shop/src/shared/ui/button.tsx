// 이 파일은 shadcn/ui가 만들어 준 버튼입니다. shadcn/ui는 "설치하는 라이브러리"가 아니라 코드를 프로젝트에 복사해 주는 방식입니다.
import * as React from 'react';
// cva: 변형(variant)별 클래스를 표로 정리해 주는 도구입니다. VariantProps: 그 표에서 props 타입을 뽑아 줍니다.
import { cva, type VariantProps } from 'class-variance-authority';
// Slot: 자식 요소에 props를 넘겨 "자식을 버튼처럼" 만드는 Radix 도구입니다(asChild).
import { Slot } from 'radix-ui';

// 클래스 이름을 합치는 도우미입니다.
import { cn } from '@/shared/lib/utils';

// 버튼의 클래스 조합표입니다. buttonVariants({ variant, size })를 부르면 클래스 문자열이 나옵니다.
const buttonVariants = cva(
  // 모든 버튼의 공통 클래스입니다. outline-none만 쓰지 않고 focus-visible 때 테두리·링을 보여 초점 표시를 유지합니다.
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-sm font-medium whitespace-nowrap transition-all outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    // 변형 축입니다. 축마다 값을 하나씩 고릅니다.
    variants: {
      // 색·성격을 고르는 축입니다.
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary/90',
        destructive:
          'bg-destructive text-white hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:bg-destructive/60 dark:focus-visible:ring-destructive/40',
        outline:
          'border bg-background shadow-xs hover:bg-accent hover:text-accent-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
        ghost: 'hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      // 크기를 고르는 축입니다.
      size: {
        default: 'h-9 px-4 py-2 has-[>svg]:px-3',
        xs: "h-6 gap-1 rounded-md px-2 text-xs has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: 'h-8 gap-1.5 rounded-md px-3 has-[>svg]:px-2.5',
        lg: 'h-10 rounded-md px-6 has-[>svg]:px-4',
        icon: 'size-9',
        'icon-xs': "size-6 rounded-md [&_svg:not([class*='size-'])]:size-3",
        'icon-sm': 'size-8',
        'icon-lg': 'size-10',
      },
    },
    // 아무것도 고르지 않았을 때의 기본값입니다.
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

/**
 * 버튼입니다. 기본은 <button>이고, asChild를 주면 자식 요소(예: 링크)가 버튼 모양을 입습니다.
 * React 19부터 ref는 일반 prop이라 forwardRef 없이 `...props`로 함께 전달됩니다.
 */
function Button({
  className,
  variant = 'default',
  size = 'default',
  asChild = false,
  // 나머지 props(onClick·disabled·ref 등)를 모두 모읍니다.
  ...props
  // <button>이 받는 모든 props + 변형 props + asChild를 받습니다.
}: React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  // asChild면 Slot(자식에게 props를 넘김), 아니면 진짜 button 요소를 씁니다.
  const Comp = asChild ? Slot.Root : 'button';

  return (
    <Comp
      // data-* 속성은 CSS나 테스트에서 이 버튼을 고를 때 쓰는 표시입니다.
      data-slot="button"
      data-variant={variant}
      data-size={size}
      // 변형 클래스와 바깥에서 준 className을 합칩니다(겹치면 바깥 것이 이김).
      className={cn(buttonVariants({ variant, size, className }))}
      // 나머지 props를 그대로 전달합니다.
      {...props}
    />
  );
}

// 버튼과, 링크 등에 버튼 모양만 입힐 때 쓰는 클래스 함수를 함께 내보냅니다.
export { Button, buttonVariants };
