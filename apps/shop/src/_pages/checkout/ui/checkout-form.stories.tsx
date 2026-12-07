// 스토리에서 쓰는 가짜 함수입니다.
import { fn } from 'storybook/test';

// 기본 관세 설정과 계산 함수입니다.
import { DEFAULT_CUSTOMS_CONFIG, estimateCustoms } from '@snb/domain';

// 스토리 대상 컴포넌트입니다.
import { CheckoutForm } from './checkout-form';

// 스토리 타입입니다.
import type { Meta, StoryObj } from '@storybook/nextjs-vite';

const meta = {
  title: 'pages/checkout/CheckoutForm',
  component: CheckoutForm,
  parameters: { layout: 'padded' },
  // 실제 주문서처럼 폭을 640px로 제한합니다.
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 640 }}>
        <Story />
      </div>
    ),
  ],
  // 기본 props: 쌍수도 한 점을 국내로 보내는 주문입니다.
  args: {
    destination: 'KR',
    lines: [{ swordId: 'sw-001', quantity: 1 }],
    needsPermit: true,
    permitNote: '도검은 목록통관 대상이 아니며 경찰청 수입허가를 받아 일반 수입신고를 해야 합니다.',
    // 쌍수도 1점을 국내로 보낼 때 주문 요약에 보이는 결제 금액입니다.
    expectedTotal: estimateCustoms([{ origin: 'KR', unitPrice: 17_600_000, quantity: 1 }], 'KR', DEFAULT_CUSTOMS_CONFIG)
      .totals.total,
    swordNames: { 'sw-001': '쌍수도' },
    onPlaced: fn(),
  },
} satisfies Meta<typeof CheckoutForm>;

export default meta;
type Story = StoryObj<typeof meta>;

// 소지 허가 확인란이 있는 주문서입니다.
export const WithPermit: Story = {};
// 장식용 도검만 담아 확인란이 없는 주문서입니다.
export const DecorativeOnly: Story = { args: { needsPermit: false } };
