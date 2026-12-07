// 스토리에서는 실제 시드 도검을 씁니다.
import { SEED_SWORDS } from '@snb/mocks';

// 스토리 대상 컴포넌트입니다.
import { CompareView } from './compare-view';

// 스토리 타입입니다.
import type { Meta, StoryObj } from '@storybook/nextjs-vite';

// 고르기 칸의 선택지로 시드 앞쪽 12점만 씁니다.
const options = SEED_SWORDS.slice(0, 12).map(({ slug, name, category }) => ({ slug, name, category }));

const meta = {
  title: 'pages/compare/CompareView',
  component: CompareView,
  parameters: { layout: 'padded' },
  args: { slugs: [], options, initialSwords: [] },
} satisfies Meta<typeof CompareView>;

export default meta;
type Story = StoryObj<typeof meta>;

// 아무것도 고르지 않은 상태입니다.
export const Empty: Story = {};
// 세 점을 고른 상태입니다. 그림과 제원 표가 보입니다.
export const ThreeSwords: Story = {
  args: {
    slugs: ['ssangsudo', 'hwando', 'wakizashi'],
    initialSwords: SEED_SWORDS.filter((sword) => ['ssangsudo', 'hwando', 'wakizashi'].includes(sword.slug)),
  },
};
