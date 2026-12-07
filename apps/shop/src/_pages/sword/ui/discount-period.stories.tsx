// 스토리 대상 컴포넌트입니다.
import { DiscountPeriod } from './discount-period';

// 스토리 타입입니다.
import type { Meta, StoryObj } from '@storybook/nextjs-vite';

const meta = {
  title: 'pages/sword/DiscountPeriod',
  component: DiscountPeriod,
  // 기본 props: 2999년 말에 끝나는 10% 할인입니다(항상 "할인 중"으로 보이도록 먼 날짜).
  args: { sword: { discount: { rate: 10, endsAt: '2999-12-31' } }, className: 'text-sm text-ink-muted' },
} satisfies Meta<typeof DiscountPeriod>;

export default meta;
type Story = StoryObj<typeof meta>;

// 할인 중: 끝나는 날을 알립니다.
export const EndsOn: Story = {};
// 시작 전: 시작하는 날과 할인율을 알립니다.
export const StartsOn: Story = { args: { sword: { discount: { rate: 15, startsAt: '2999-01-01' } } } };
