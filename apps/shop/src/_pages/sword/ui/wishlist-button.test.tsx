// 그려진 화면에서 요소를 찾는 도구입니다.
import { screen } from '@testing-library/react';
// 실제 사용자처럼 클릭합니다.
import userEvent from '@testing-library/user-event';

// 찜 저장소를 직접 확인하려고 가져옵니다.
import { useWishlistStore } from '@/entities/wishlist';
// 번역 제공자로 감싸 그리는 도우미입니다.
import { renderWithProviders } from '@/shared/lib/test';

// 테스트 대상입니다.
import { WishlistButton } from './wishlist-button';

describe('WishlistButton', () => {
  // 테스트마다 찜 목록을 비웁니다.
  beforeEach(() => useWishlistStore.setState({ ids: [] }));

  it('누르면 눌림 상태와 찜 목록이 함께 바뀐다', async () => {
    renderWithProviders(<WishlistButton swordId="sw-001" />);
    const user = userEvent.setup();
    // 버튼을 이름으로 찾습니다.
    const button = await screen.findByRole('button', { name: '찜하기' });
    // 처음에는 눌리지 않은 상태이고,
    expect(button).toHaveAttribute('aria-pressed', 'false');
    await user.click(button);
    // 누르면 눌린 상태가 되며 저장소에도 들어갑니다.
    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(useWishlistStore.getState().ids).toEqual(['sw-001']);
  });
});
