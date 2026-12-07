// 'use client': 토스트는 브라우저에서만 뜨므로 클라이언트 컴포넌트입니다. shadcn/ui가 만들어 준 파일입니다.
'use client';

// 알림 종류별 아이콘입니다.
import { CircleCheckIcon, InfoIcon, Loader2Icon, OctagonXIcon, TriangleAlertIcon } from 'lucide-react';
// sonner의 Toaster를 Sonner라는 이름으로 가져옵니다(아래에서 같은 이름의 컴포넌트를 내보내려고).
import { Toaster as Sonner, type ToasterProps } from 'sonner';

/**
 * 토스트 알림이 그려질 자리입니다. 레이아웃에 한 번만 두고, 어디서든 `toast('문구')`를 부르면 여기에 뜹니다.
 */
const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      // 이 사이트는 밝은 배경만 쓰므로 밝은 테마로 고정합니다.
      theme="light"
      // 인쇄할 때는 알림을 숨깁니다.
      className="toaster group print:hidden"
      // 종류별 아이콘을 우리 아이콘으로 바꿉니다.
      icons={{
        success: <CircleCheckIcon className="size-4" />,
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        error: <OctagonXIcon className="size-4" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      // CSS 변수로 색·모서리를 사이트 토큰에 맞춥니다.
      style={
        {
          '--normal-bg': 'var(--popover)',
          '--normal-text': 'var(--popover-foreground)',
          '--normal-border': 'var(--border)',
          '--border-radius': 'var(--radius)',
          // CSS 변수('--이름')는 style 타입에 없어서 타입을 맞춰 줍니다(shadcn/ui 원본 그대로).
        } as React.CSSProperties
      }
      // 쓰는 쪽이 준 props로 덮어쓸 수 있게 마지막에 펼칩니다.
      {...props}
    />
  );
};

export { Toaster };
