// 오류 화면의 컴포넌트 테스트입니다. 가짜 브라우저(jsdom)에 그리고, 사용자가 보는 역할·이름으로 요소를 찾습니다.
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { RouteError } from './route-error';

describe('RouteError', () => {
  // 제목이 보이고, 다시 시도 버튼이 retry를 부르며, 대시보드 링크가 있는지 확인합니다.
  it('오류를 알리고 다시 시도하거나 대시보드로 갈 수 있다', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const retry = vi.fn();
    render(<RouteError error={new Error('boom')} retry={retry} />);
    expect(screen.getByRole('heading', { level: 1, name: '화면을 그리지 못했습니다' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '대시보드로 가기' })).toHaveAttribute('href', '/');
    await userEvent.click(screen.getByRole('button', { name: '다시 시도' }));
    expect(retry).toHaveBeenCalledOnce();
  });
});
