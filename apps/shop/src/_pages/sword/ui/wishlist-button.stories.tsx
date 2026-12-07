// 스토리 대상 컴포넌트입니다.
import { WishlistButton } from './wishlist-button';

// 스토리 타입입니다.
import type { Meta, StoryObj } from '@storybook/nextjs-vite';

const meta = {
  title: 'pages/sword/WishlistButton',
  component: WishlistButton,
  args: { swordId: 'sw-001' },
} satisfies Meta<typeof WishlistButton>;

export default meta;
type Story = StoryObj<typeof meta>;

// 기본 상태입니다. 눌러 보면 하트가 채워집니다.
export const Default: Story = {};
