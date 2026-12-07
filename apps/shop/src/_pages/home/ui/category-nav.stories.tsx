// 스토리 대상 컴포넌트입니다.
import { CategoryNav } from './category-nav';

// 스토리 타입입니다.
import type { Meta, StoryObj } from '@storybook/nextjs-vite';

const meta = {
  title: 'pages/home/CategoryNav',
  component: CategoryNav,
  // 화면 폭 전체를 쓰는 배치로 보여 줍니다.
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof CategoryNav>;

export default meta;
type Story = StoryObj<typeof meta>;

// '전체'가 현재인 상태입니다.
export const All: Story = {};
// '신화·전설'이 현재인 상태입니다.
export const Legend: Story = { args: { current: 'legend' } };
