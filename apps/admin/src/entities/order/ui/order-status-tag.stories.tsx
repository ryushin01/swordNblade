// 주문 상태 표시의 스토리입니다.
import { Flex } from 'antd';

import { ORDER_STATUS_LABEL, type OrderStatus } from '@snb/domain';

import { OrderStatusTag } from './order-status-tag';

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

const meta = {
  title: 'entities/order/OrderStatusTag',
  component: OrderStatusTag,
  args: { status: 'paid' },
} satisfies Meta<typeof OrderStatusTag>;
export default meta;
type Story = StoryObj<typeof meta>;

// 한 가지 상태만 보여 줍니다.
export const Paid: Story = {};
// 모든 상태를 나란히 보여 줍니다. 색 대비와 글자를 한눈에 확인할 수 있습니다.
export const All: Story = {
  render: () => (
    <Flex vertical gap={8}>
      {(Object.keys(ORDER_STATUS_LABEL) as OrderStatus[]).map((status) => (
        <OrderStatusTag key={status} status={status} />
      ))}
    </Flex>
  ),
};
