// 스토리에서는 실제 시드 도검을 씁니다.
import { SEED_SWORDS } from '@snb/mocks';

// 스토리 대상 컴포넌트입니다.
import { SwordGallery } from './sword-gallery';

// 스토리 타입입니다.
import type { Meta, StoryObj } from '@storybook/nextjs-vite';

// 첫 번째 시드 도검입니다.
const sword = SEED_SWORDS[0]!;

const meta = {
  title: 'pages/sword/SwordGallery',
  component: SwordGallery,
  parameters: { layout: 'padded' },
  // 상세 화면의 갤러리 칸 크기를 흉내 냅니다.
  decorators: [
    (Story) => (
      <div style={{ width: 560, height: 680 }}>
        <Story />
      </div>
    ),
  ],
  args: { sword, reliefLabel: `${sword.name} 부조 일러스트: ${sword.summary}` },
} satisfies Meta<typeof SwordGallery>;

export default meta;
type Story = StoryObj<typeof meta>;

// 부조 그림 시점들(전체·손잡이·칼끝 등)을 넘겨 볼 수 있습니다.
export const ReliefViews: Story = {};
