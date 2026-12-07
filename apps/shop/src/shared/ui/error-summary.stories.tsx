// 스토리 대상 컴포넌트입니다.
import { ErrorSummary } from './error-summary';

// 스토리 타입입니다.
import type { Meta, StoryObj } from '@storybook/nextjs-vite';

const meta = {
  title: 'shared/ErrorSummary',
  component: ErrorSummary,
  // 기본 props: 오류 문구와 틀린 칸 한 개입니다.
  args: {
    id: 'story-error',
    // 스토리에서는 초점을 옮기지 않으므로 빈 ref 모양만 줍니다.
    summaryRef: { current: null },
    message: '입력 내용을 확인해 주세요.',
    items: [{ fieldId: 'email', text: '이메일: 형식을 확인해 주세요.' }],
  },
} satisfies Meta<typeof ErrorSummary>;

export default meta;
type Story = StoryObj<typeof meta>;

// 틀린 칸 목록이 함께 나오는 상태입니다.
export const WithFields: Story = {};
// 칸 목록 없이 문구만 나오는 상태입니다(서버 오류 등).
export const MessageOnly: Story = { args: { items: [] } };
