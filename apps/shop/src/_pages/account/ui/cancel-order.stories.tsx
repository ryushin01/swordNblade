// 스토리 대상 컴포넌트입니다.
import { CancelOrder } from './cancel-order';

// 스토리 타입입니다.
import type { Meta, StoryObj } from '@storybook/nextjs-vite';

const meta = {
  title: 'pages/account/CancelOrder',
  component: CancelOrder,
  // 스토리 둘레에 여백을 줍니다.
  parameters: { layout: 'padded' },
  // 예시 주문번호입니다.
  args: { orderId: 'SNB-20261103-0002' },
} satisfies Meta<typeof CancelOrder>;

export default meta;
type Story = StoryObj<typeof meta>;

// 기본 상태(취소 버튼만 보임)입니다. 눌러 보면 확인 단계가 나옵니다.
export const Default: Story = {};
