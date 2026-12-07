// 스토리에서는 실제 시드 도검을 씁니다(스토리는 앱 번들에 들어가지 않아 크기 제한과 무관합니다).
import { SEED_SWORDS } from '@snb/mocks';

// 스토리 대상 컴포넌트입니다.
import { SwordTile } from './sword-tile';

// 스토리 타입입니다.
import type { Meta, StoryObj } from '@storybook/nextjs-vite';

const meta = {
  title: 'entities/sword/SwordTile',
  component: SwordTile,
  // 진열대 한 칸의 폭(320px)과 칸 테두리를 흉내 냅니다.
  decorators: [
    (Story) => (
      <div style={{ width: 320, border: '1px solid #c9c7c0' }}>
        <Story />
      </div>
    ),
  ],
  // 첫 번째 시드 도검입니다. `!`는 "undefined가 아님"을 TypeScript에 알리는 표시입니다.
  args: { sword: SEED_SWORDS[0]! },
} satisfies Meta<typeof SwordTile>;

export default meta;
type Story = StoryObj<typeof meta>;

// 기본: 쌍수도입니다.
export const Ssangsudo: Story = {};
// 주소 이름으로 찾은 다른 도검입니다.
export const Excalibur: Story = { args: { sword: SEED_SWORDS.find((s) => s.slug === 'excalibur')! } };
// 할인 중인 칸입니다.
export const OnSale: Story = {
  args: { sword: { ...SEED_SWORDS[0]!, discount: { rate: 10, endsAt: '2999-12-31' } } },
};
// 품절인 칸입니다. 가격 대신 '품절'이 보입니다.
export const SoldOut: Story = { args: { sword: { ...SEED_SWORDS[3]!, stock: 0 } } };
