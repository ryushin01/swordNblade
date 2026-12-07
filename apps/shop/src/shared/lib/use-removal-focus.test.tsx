// 테스트용 목록의 상태를 만듭니다.
import { useState } from 'react';
import { render, screen } from '@testing-library/react';
// userEvent: 실제 사용자처럼 클릭·키 입력을 흉내 냅니다.
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

// 테스트 대상입니다.
import { REMOVE_CONTROL_ATTRIBUTE, useRemovalFocus } from './use-removal-focus';

// 훅을 실제처럼 쓰는 작은 목록입니다. 항목을 지우면 초점이 어디로 가는지 봅니다.
function List() {
  const [items, setItems] = useState(['가', '나', '다']);
  // 빈 목록 안내가 <p>이므로 요소 타입을 알려 줍니다.
  const { fallbackRef, beforeRemove } = useRemovalFocus<HTMLParagraphElement>();
  // 모두 지우면 목록 대신 빈 목록 안내를 그립니다. tabIndex={-1}은 "Tab으로는 못 가지만 코드로는 초점을 줄 수 있음"입니다.
  if (items.length === 0) {
    return (
      <p ref={fallbackRef} tabIndex={-1}>
        비었습니다
      </p>
    );
  }
  return (
    <ul>
      {items.map((item) => (
        <li key={item}>
          <button
            type="button"
            // data 속성 이름이 상수라서, 계산된 키로 만든 객체를 펼쳐 붙입니다.
            {...{ [REMOVE_CONTROL_ATTRIBUTE]: '' }}
            onClick={(event) => {
              // 지우기 전에 초점을 먼저 옮깁니다.
              beforeRemove(event.currentTarget);
              // 그다음 항목을 지웁니다.
              setItems((current) => current.filter((value) => value !== item));
            }}
          >
            {item} 빼기
          </button>
        </li>
      ))}
    </ul>
  );
}

describe('useRemovalFocus', () => {
  it('지우면 다음 항목, 마지막이면 앞 항목, 모두 지우면 빈 목록 안내로 초점을 옮긴다', async () => {
    // 사용자 조작을 흉내 낼 도구를 준비합니다.
    const user = userEvent.setup();
    render(<List />);
    // 첫 항목을 지우면 다음 항목으로 갑니다.
    await user.click(screen.getByRole('button', { name: '가 빼기' }));
    expect(screen.getByRole('button', { name: '나 빼기' })).toHaveFocus();
    // 마지막 항목을 지우면 앞 항목으로 갑니다.
    await user.click(screen.getByRole('button', { name: '다 빼기' }));
    expect(screen.getByRole('button', { name: '나 빼기' })).toHaveFocus();
    // 남은 하나를 지우면 빈 목록 안내로 갑니다.
    await user.click(screen.getByRole('button', { name: '나 빼기' }));
    expect(screen.getByText('비었습니다')).toHaveFocus();
  });
});
