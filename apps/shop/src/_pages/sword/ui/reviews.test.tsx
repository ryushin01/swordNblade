// 그려진 화면에서 요소를 찾는 도구입니다.
import { screen } from '@testing-library/react';
// 실제 사용자처럼 입력·클릭합니다.
import userEvent from '@testing-library/user-event';
// Vitest 함수를 직접 가져옵니다.
import { describe, expect, it } from 'vitest';

// 제공자로 감싸 그리는 도우미입니다.
import { renderWithProviders } from '@/shared/lib/test';

// 테스트 대상(후기 폼)입니다.
import { ReviewForm } from './reviews';

describe('ReviewForm', () => {
  it('별점을 고르지 않으면 별점 묶음에 오류를 잇고 첫 별점으로 초점을 옮긴다', async () => {
    const user = userEvent.setup();
    renderWithProviders(<ReviewForm slug="ssangsudo" />);
    // 아무것도 고르지 않고 등록을 누릅니다.
    await user.click(screen.getByRole('button', { name: '후기 등록' }));
    // 별점 묶음(group)이 오류 문구를 설명으로 갖고, 초점이 첫 별점으로 갑니다.
    expect(screen.getByRole('group', { name: '별점' })).toHaveAccessibleDescription('별점을 골라 주세요.');
    expect(screen.getAllByRole('radio')[0]).toHaveFocus();
    // 별점을 고르면 오류가 사라집니다.
    await user.click(screen.getAllByRole('radio')[1]!);
    expect(screen.queryByText('별점을 골라 주세요.')).not.toBeInTheDocument();
  });

  it('내용이 비면 내용 칸을 틀린 칸으로 표시하고 오류를 이어 읽게 한 뒤 초점을 옮긴다', async () => {
    const user = userEvent.setup();
    renderWithProviders(<ReviewForm slug="ssangsudo" />);
    // 별점만 고르고 글은 비워 둡니다.
    await user.click(screen.getAllByRole('radio')[0]!);
    const text = screen.getByRole('textbox', { name: '후기 내용' });
    // 초점이 닿는 순간 화면 낭독기가 읽을 상태를 기록합니다(초점을 옮긴 뒤에 오류가 붙으면 읽히지 않을 수 있음).
    const onFocus: { invalid: string | null; description: string | null }[] = [];
    text.addEventListener('focus', () =>
      onFocus.push({ invalid: text.getAttribute('aria-invalid'), description: text.getAttribute('aria-describedby') }),
    );
    await user.click(screen.getByRole('button', { name: '후기 등록' }));
    // 글 칸이 잘못된 입력으로 표시되고 오류 문구와 연결되며 초점을 받습니다.
    expect(text).toHaveAttribute('aria-invalid', 'true');
    expect(text).toHaveAccessibleDescription(/후기 내용을 입력해 주세요\./);
    expect(text).toHaveFocus();
    // 초점이 닿은 그 순간에 이미 오류 연결이 돼 있었는지 확인합니다(flushSync의 효과).
    expect(onFocus.at(-1)).toEqual({ invalid: 'true', description: text.getAttribute('aria-describedby') });

    // 내용을 쓰면 오류가 사라집니다.
    await user.type(text, '좋은 칼입니다.');
    expect(text).not.toHaveAttribute('aria-invalid');
    expect(screen.queryByText('후기 내용을 입력해 주세요.')).not.toBeInTheDocument();
  });

  it('별점 오류도 첫 별점에 초점이 닿을 때 이미 묶음 설명으로 이어져 있다', async () => {
    const user = userEvent.setup();
    renderWithProviders(<ReviewForm slug="ssangsudo" />);
    // 별점 묶음과 첫 별점을 찾습니다.
    const group = screen.getByRole('group', { name: '별점' });
    const first = screen.getAllByRole('radio')[0]!;
    // 첫 별점에 초점이 닿는 순간의 묶음 설명을 기록합니다.
    const describedOnFocus: (string | null)[] = [];
    first.addEventListener('focus', () => describedOnFocus.push(group.getAttribute('aria-describedby')));
    await user.click(screen.getByRole('button', { name: '후기 등록' }));
    expect(first).toHaveFocus();
    // 그 순간에 이미 오류 문구가 연결돼 있어야 합니다.
    expect(describedOnFocus.at(-1)).toBeTruthy();
  });
});
