// 그려진 화면에서 요소를 찾는 도구입니다.
import { screen } from '@testing-library/react';
// 실제 사용자처럼 클릭합니다.
import userEvent from '@testing-library/user-event';
// Vitest 함수를 직접 가져옵니다.
import { describe, expect, it, vi } from 'vitest';

// 번역 제공자로 감싸 그리는 도우미입니다.
import { renderWithProviders } from '@/shared/lib/test';

// 테스트 대상입니다.
import { RouteError } from './route-error';

// vi.mock은 파일 맨 위로 끌어올려져 실행되므로, 그 안에서 쓸 가짜 함수도 vi.hoisted로 함께 끌어올립니다.
const reportError = vi.hoisted(() => vi.fn());
// 모니터링 모듈을 가짜로 바꿔, 실제로 Sentry에 보내지 않고 불렸는지만 봅니다.
vi.mock('../monitoring', () => ({ reportError }));

describe('RouteError', () => {
  it('화면 언어로 알리고, 다시 시도하면 retry를 부르며 오류를 모니터링으로 보낸다', async () => {
    // 다시 시도 때 불릴 가짜 함수와 예시 오류입니다.
    const retry = vi.fn();
    const error = new Error('boom');
    renderWithProviders(<RouteError error={error} retry={retry} />);
    // 제목(h1)과 돌아가기 링크가 한국어로 보이는지 봅니다.
    expect(screen.getByRole('heading', { level: 1, name: '화면을 그리지 못했습니다' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '검의 회랑으로 돌아가기' })).toHaveAttribute('href', '/');
    // 다시 시도 버튼을 누르면,
    await userEvent.click(screen.getByRole('button', { name: '다시 시도' }));
    // retry가 한 번 불리고 오류가 모니터링으로 전달됩니다.
    expect(retry).toHaveBeenCalledOnce();
    expect(reportError).toHaveBeenCalledWith(error);
  });

  it('영어 화면에서는 영어로 알린다', () => {
    // Error 객체가 아닌 값(문자열)이 던져져도 화면이 그려져야 합니다.
    renderWithProviders(<RouteError error="not an Error" retry={vi.fn()} />, { locale: 'en' });
    expect(screen.getByRole('heading', { level: 1, name: 'Something went wrong' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to the Hall of Blades' })).toHaveAttribute('href', '/en');
  });
});
