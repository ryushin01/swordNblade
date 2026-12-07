// 화면에서 찾기와 기다리기입니다.
import { screen, waitFor } from '@testing-library/react';
// 실제 사용자처럼 클릭합니다.
import userEvent from '@testing-library/user-event';
// Vitest 함수를 직접 가져옵니다.
import { afterEach, describe, expect, it, vi } from 'vitest';

// 번역 제공자로 감싸 그리는 도우미입니다.
import { renderWithProviders } from '@/shared/lib/test';

// 테스트 대상입니다.
import { ShareButton } from './share-button';

// 토스트를 가짜로 바꿔, 어떤 문구로 불렸는지만 봅니다.
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock('sonner', () => ({ toast }));

describe('ShareButton', () => {
  // 테스트마다 전역 변경과 가짜 공유 기능, 호출 기록을 되돌립니다.
  afterEach(() => {
    vi.unstubAllGlobals();
    Reflect.deleteProperty(navigator, 'share');
    toast.success.mockClear();
    toast.error.mockClear();
  });

  it('공유 시트가 있으면 도검 주소(검색 조건 없이)와 이름·소개로 연다', async () => {
    // 공유 기능이 있는 브라우저를 흉내 냅니다(jsdom에는 navigator.share가 없습니다).
    const share = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'share', { value: share, configurable: true });
    // 주소에 검색 조건을 붙여 둡니다.
    window.history.replaceState(null, '', '/swords/ssangsudo?from=wall');
    renderWithProviders(<ShareButton title="쌍수도" text="조선의 양손 도" />);
    await userEvent.click(screen.getByRole('button', { name: '공유하기' }));
    // 공유할 주소에는 검색 조건(?from=wall)이 빠져 있어야 합니다.
    expect(share).toHaveBeenCalledWith({
      title: '쌍수도',
      text: '조선의 양손 도',
      url: `${window.location.origin}/swords/ssangsudo`,
    });
    // 공유 시트를 열었으니 복사 알림은 뜨지 않습니다.
    expect(toast.success).not.toHaveBeenCalled();
  });

  it('withQuery를 주면 주소 뒤의 값까지 담아 공유한다(도검 비교: 무엇을 골랐는지가 주소에 있음)', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'share', { value: share, configurable: true });
    window.history.replaceState(null, '', '/compare?a=ssangsudo&b=claymore#top');
    renderWithProviders(<ShareButton title="도검 비교" text="쌍수도 · 클레이모어" withQuery />);
    await userEvent.click(screen.getByRole('button', { name: '공유하기' }));
    // ?뒤의 값은 담고, #뒤는 뺍니다.
    expect(share).toHaveBeenCalledWith({
      title: '도검 비교',
      text: '쌍수도 · 클레이모어',
      url: `${window.location.origin}/compare?a=ssangsudo&b=claymore`,
    });
  });

  it('공유 시트를 닫으면 아무것도 하지 않고, 공유 시트가 없으면 주소를 복사해 알린다', async () => {
    // 사용자가 공유 시트를 닫은 경우(AbortError)를 흉내 냅니다.
    Object.defineProperty(navigator, 'share', {
      value: vi.fn().mockRejectedValue(new DOMException('닫음', 'AbortError')),
      configurable: true,
    });
    const user = userEvent.setup();
    // 클립보드 쓰기를 가짜로 바꿉니다.
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);
    renderWithProviders(<ShareButton title="쌍수도" text="" />);
    await user.click(screen.getByRole('button', { name: '공유하기' }));
    // 닫은 것은 실패가 아니므로 복사로 넘어가지 않습니다.
    expect(writeText).not.toHaveBeenCalled();

    // 이번에는 공유 기능을 없애고 다시 누릅니다.
    Reflect.deleteProperty(navigator, 'share');
    await user.click(screen.getByRole('button', { name: '공유하기' }));
    // 주소를 복사하고 알립니다.
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('주소를 복사했습니다.'));
    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}${window.location.pathname}`);
  });

  it('복사하지 못하면 주소창에서 복사하라고 알린다', async () => {
    const user = userEvent.setup();
    // 복사가 거절되는 경우입니다.
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'));
    renderWithProviders(<ShareButton title="쌍수도" text="" />);
    await user.click(screen.getByRole('button', { name: '공유하기' }));
    // 직접 복사하라는 안내가 뜹니다.
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('주소를 복사하지 못했습니다. 주소창의 주소를 복사해 주세요.'),
    );
  });
});
