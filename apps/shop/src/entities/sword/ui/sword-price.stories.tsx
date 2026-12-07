// 스토리 대상 컴포넌트입니다.
import { SwordPrice } from './sword-price';

// 스토리 타입입니다.
import type { Meta, StoryObj } from '@storybook/nextjs-vite';

const meta = {
  title: 'entities/sword/SwordPrice',
  component: SwordPrice,
  // 기본 props: 기간 없이 10% 할인 중인 도검입니다.
  args: { sword: { price: 2_900_000, discount: { rate: 10 } }, size: 'lg' },
} satisfies Meta<typeof SwordPrice>;

export default meta;
type Story = StoryObj<typeof meta>;

// 할인 중, 큰 크기입니다.
export const OnSale: Story = {};
// 목록 칸처럼 부모 글자 크기를 따르는 경우입니다.
export const Inline: Story = { args: { size: 'inherit' } };
// 시작 전인 할인은 정가로 보입니다.
export const Upcoming: Story = {
  args: { sword: { price: 2_900_000, discount: { rate: 15, startsAt: '2999-01-01' } } },
};
// 할인이 없는 도검입니다.
export const NoDiscount: Story = { args: { sword: { price: 2_900_000 } } };
