// 스토리 대상 컴포넌트입니다.
import { LoginForm } from './login-form';

// 스토리 타입입니다.
import type { Meta, StoryObj } from '@storybook/nextjs-vite';

const meta = {
  title: 'pages/login/LoginForm',
  component: LoginForm,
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
} satisfies Meta<typeof LoginForm>;

export default meta;
type Story = StoryObj<typeof meta>;

// 빈 로그인 폼입니다.
export const Default: Story = {};
