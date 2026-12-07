// 구역 제목도 이 파일에서 함께 보여 줍니다.
import { OrnamentHeading } from './ornament-heading';
// 스토리 대상 컴포넌트입니다.
import { Wordmark } from './wordmark';

// 스토리 타입입니다.
import type { Meta, StoryObj } from '@storybook/nextjs-vite';

const meta = { title: 'shared/ui/Wordmark', component: Wordmark } satisfies Meta<typeof Wordmark>;
export default meta;
type Story = StoryObj<typeof meta>;

// 글자 로고의 기본 모습입니다.
export const Default: Story = {};

// 구역 작은 제목의 모습입니다. args 대신 render로 직접 그립니다.
export const Heading: StoryObj<typeof OrnamentHeading> = {
  render: () => (
    <div style={{ width: 360 }}>
      <OrnamentHeading>전해지는 이야기</OrnamentHeading>
    </div>
  ),
};
