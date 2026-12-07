// 오류 화면의 스토리입니다. Storybook에서 관리 메뉴 없이 화면만 따로 볼 수 있습니다.
import { fn } from 'storybook/test';

import { RouteError } from './route-error';

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

// 스토리 묶음 설정입니다.
const meta = {
  title: 'app/RouteError',
  component: RouteError,
  args: { error: new Error('스토리 예시 오류'), retry: fn() },
} satisfies Meta<typeof RouteError>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 화면을 그리다 오류가 나면 관리 메뉴 안에 보이는 화면 */
export const Default: Story = {};
