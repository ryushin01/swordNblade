// 스토리 대상 컴포넌트입니다.
import { TextField } from './form-field';

// 스토리 타입입니다.
import type { Meta, StoryObj } from '@storybook/nextjs-vite';

const meta = {
  title: 'shared/ui/TextField',
  component: TextField,
  // decorators: 스토리를 감싸는 틀입니다. 실제 폼처럼 폭을 360px로 제한합니다.
  decorators: [
    (Story) => (
      <div style={{ width: 360 }}>
        <Story />
      </div>
    ),
  ],
  // 기본 props: 필수 표시와 도움말이 있는 이메일 칸입니다.
  args: { label: '이메일', name: 'email', type: 'email', required: true, hint: '주문 확인 메일을 보내 드립니다.' },
} satisfies Meta<typeof TextField>;

export default meta;
type Story = StoryObj<typeof meta>;

// 기본 상태입니다.
export const Default: Story = {};
// 오류 상태: 빨간 테두리와 오류 문구가 보이는지 확인합니다.
export const WithError: Story = {
  args: { defaultValue: 'nope', error: '이메일을 example@domain.com 형식으로 입력해 주세요.' },
};
