// 스토리 대상 컴포넌트입니다.
import { Avatar } from './avatar';

// Meta: 스토리 묶음의 설정 타입, StoryObj: 스토리 하나의 타입입니다.
import type { Meta, StoryObj } from '@storybook/nextjs-vite';

// Storybook은 컴포넌트를 앱과 떨어뜨려 "상태별로" 그려 보는 도구입니다. 이 객체가 묶음 설정입니다.
const meta = {
  // Storybook 왼쪽 목록에 보이는 경로입니다.
  title: 'shared/Avatar',
  component: Avatar,
  // 모든 스토리가 함께 쓰는 기본 props입니다.
  args: { name: '김*상' },
  // `satisfies`는 타입에 맞는지 검사만 하고, 객체의 구체적인 타입은 그대로 남깁니다.
} satisfies Meta<typeof Avatar>;

// Storybook은 default export로 묶음 설정을 읽습니다.
export default meta;
type Story = StoryObj<typeof meta>;

// 사진이 없는 기본 상태: 이름 첫 글자를 보여 줍니다.
export const Initial: Story = {};
// 없는 사진 주소를 줘서, 불러오기에 실패하면 첫 글자로 바뀌는지 봅니다.
export const BrokenPhotoFallsBack: Story = { args: { src: '/no-such-image.jpg' } };
