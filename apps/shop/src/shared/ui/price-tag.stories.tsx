// 스토리 대상 컴포넌트입니다.
import { PriceTag } from './price-tag';

// 스토리 타입입니다.
import type { Meta, StoryObj } from '@storybook/nextjs-vite';

const meta = {
  title: 'shared/ui/PriceTag',
  component: PriceTag,
  // 기본 props: 15% 할인 중인 가격입니다.
  args: { price: 57_800, listPrice: 68_000, rate: 15 },
} satisfies Meta<typeof PriceTag>;

export default meta;
type Story = StoryObj<typeof meta>;

// 할인 중: 정가에 줄을 긋고 할인가·할인율을 보여 줍니다.
export const OnSale: Story = {};
// 상세 화면용 큰 크기입니다.
export const Large: Story = { args: { size: 'lg' } };
// 할인이 없으면 금액만 나옵니다.
export const NoDiscount: Story = { args: { price: 68_000, listPrice: 68_000, rate: 0 } };
// 주문 영수증처럼 할인율 없이 정가만 아는 경우입니다.
export const WithoutRate: Story = { args: { price: 115_600, listPrice: 136_000, rate: undefined } };
