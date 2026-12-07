// fireEvent: 이벤트를 직접 일으킵니다(여기서는 이미지 로딩 실패).
import { fireEvent, render, screen } from '@testing-library/react';

// 테스트 대상입니다.
import { Avatar } from './avatar';

describe('Avatar', () => {
  it('사진이 없으면 이름 첫 글자를 보여 준다', () => {
    render(<Avatar name="김*상" />);
    // 이름 '김*상'의 첫 글자 '김'이 보여야 합니다.
    expect(screen.getByText('김')).toBeInTheDocument();
  });

  it('사진을 못 불러오면 첫 글자로 바꾼다', () => {
    // container는 그려진 DOM의 뿌리입니다. 장식 이미지(alt="")는 역할로 찾을 수 없어 직접 찾습니다.
    const { container } = render(<Avatar name="김*상" src="/x.jpg" />);
    // 이미지 불러오기가 실패한 것처럼 error 이벤트를 일으킵니다. `!`는 "null이 아님"을 TypeScript에 알리는 표시입니다.
    fireEvent.error(container.querySelector('img')!);
    // 첫 글자로 바뀌고, 깨진 이미지는 사라져야 합니다.
    expect(screen.getByText('김')).toBeInTheDocument();
    expect(container.querySelector('img')).toBeNull();
  });
});
