// fn(): 스토리에서 "불렸는지" 기록하는 가짜 함수입니다. Storybook의 Actions 패널에 찍힙니다.
import { fn } from 'storybook/test';

// 스토리 대상 컴포넌트입니다.
import { RouteError } from './route-error';

// 스토리 타입입니다.
import type { Meta, StoryObj } from '@storybook/nextjs-vite';

const meta = {
  title: 'app/RouteError',
  component: RouteError,
  // 예시 오류와 가짜 retry를 넘깁니다.
  args: { error: new Error('스토리 예시 오류'), retry: fn() },
} satisfies Meta<typeof RouteError>;

export default meta;
type Story = StoryObj<typeof meta>;

// 화면을 그리다 오류가 나면 머리글·바닥글 안에 보이는 화면입니다. 도구 막대에서 언어를 바꿔 볼 수 있습니다.
export const Default: Story = {};
