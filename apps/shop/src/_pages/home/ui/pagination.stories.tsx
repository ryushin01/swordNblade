// 스토리 대상 컴포넌트입니다.
import { Pagination } from './pagination';

// 스토리 타입입니다.
import type { Meta, StoryObj } from '@storybook/nextjs-vite';

const meta = {
  title: 'pages/home/Pagination',
  component: Pagination,
  parameters: { layout: 'padded' },
  // 기본 props: 9쪽 중 1쪽입니다.
  args: { page: 1, pages: 9, query: {} },
} satisfies Meta<typeof Pagination>;

export default meta;
type Story = StoryObj<typeof meta>;

// 첫 쪽: 이전 화살표가 비활성입니다.
export const FirstPage: Story = {};
// 가운데 쪽: 분류 조건이 링크에 이어집니다.
export const MiddlePage: Story = { args: { page: 5, query: { category: 'legend' } } };
// 마지막 쪽: 다음 화살표가 비활성입니다.
export const LastPage: Story = { args: { page: 9 } };
