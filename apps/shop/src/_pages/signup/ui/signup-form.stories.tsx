// 스토리 대상 컴포넌트입니다.
import { SignupForm } from './signup-form';

// 스토리 타입입니다.
import type { Meta, StoryObj } from '@storybook/nextjs-vite';

const meta = {
  title: 'pages/signup/SignupForm',
  component: SignupForm,
  parameters: { layout: 'padded' },
  // 실제 화면처럼 폭을 448px로 제한합니다.
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 448 }}>
        <Story />
      </div>
    ),
  ],
  args: { next: '/account' },
} satisfies Meta<typeof SignupForm>;

export default meta;
type Story = StoryObj<typeof meta>;

// 빈 가입 폼입니다.
export const Default: Story = {};
