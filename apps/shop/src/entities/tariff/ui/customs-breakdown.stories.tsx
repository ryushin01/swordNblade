// 기본 관세 설정과 관세 계산 함수입니다.
import { DEFAULT_CUSTOMS_CONFIG, estimateCustoms } from '@snb/domain';

// 스토리 대상 컴포넌트입니다.
import { CustomsBreakdown } from './customs-breakdown';

// 스토리 타입입니다.
import type { Meta, StoryObj } from '@storybook/nextjs-vite';

const meta = {
  title: 'entities/tariff/CustomsBreakdown',
  component: CustomsBreakdown,
  // 주문 요약 칸의 폭(420px)을 흉내 냅니다.
  decorators: [
    (Story) => (
      <div style={{ width: 420 }}>
        <Story />
      </div>
    ),
  ],
  args: {
    config: DEFAULT_CUSTOMS_CONFIG,
    // 실제 계산 함수로 예상액을 만들어 넣습니다. (상품 목록, 배송 국가, 관세 설정) 순서입니다.
    estimate: estimateCustoms(
      [
        { origin: 'JP', unitPrice: 4_500_000, quantity: 1 },
        { origin: 'KR', unitPrice: 6_800_000, quantity: 1 },
      ],
      'KR',
      DEFAULT_CUSTOMS_CONFIG,
    ),
  },
} satisfies Meta<typeof CustomsBreakdown>;

export default meta;
type Story = StoryObj<typeof meta>;

// 해외 직구(일본 출고)와 국내 출고가 섞인 장바구니입니다.
export const ImportToKorea: Story = {};

// 한국에서 미국으로 보내는 경우: FOB 기준, 부가세 없음.
export const ExportToUS: Story = {
  args: {
    estimate: estimateCustoms([{ origin: 'KR', unitPrice: 6_800_000, quantity: 1 }], 'US', DEFAULT_CUSTOMS_CONFIG),
  },
};

// 영국: 관세는 면제지만 부가세는 과세합니다.
export const VatOnlyUK: Story = {
  args: {
    estimate: estimateCustoms([{ origin: 'KR', unitPrice: 180_000, quantity: 1 }], 'GB', DEFAULT_CUSTOMS_CONFIG),
  },
};
