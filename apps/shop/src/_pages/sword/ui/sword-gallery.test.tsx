// 그려진 화면에서 요소를 찾는 도구와, 사용자의 클릭을 흉내 내는 도구입니다.
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

// 실제 시드 도검으로 확인합니다.
import { SEED_SWORDS } from '@snb/mocks';

// 번역 제공자로 감싸 그리는 도우미입니다.
import { renderWithProviders } from '@/shared/lib/test';

// 테스트 대상입니다.
import { SwordGallery } from './sword-gallery';

// 상품 사진으로 보여 주는 도검(쌍수도)과 부조로 보여 주는 도검입니다.
const photoSword = SEED_SWORDS[0]!;
const reliefSword = SEED_SWORDS[1]!;

describe('SwordGallery', () => {
  it('폴더 사진이 있는 도검은 부조 대신 사진 다섯 장을 보여 준다', async () => {
    const user = userEvent.setup();
    renderWithProviders(<SwordGallery sword={photoSword} reliefLabel="쌍수도 부조 일러스트" />);
    // 첫 장은 폴더의 첫 사진이고, 부조(같은 이름의 그림)는 없습니다.
    expect(screen.getByRole('img', { name: '쌍수도 상품 사진 1' })).toHaveAttribute(
      'src',
      '/photos/swords/ssangsudo/1.webp',
    );
    expect(screen.queryByRole('img', { name: /부조 일러스트/ })).toBeNull();
    expect(screen.getByRole('status')).toHaveTextContent('1 / 5: 사진 1');

    // 썸네일을 누르면 그 사진으로 바뀌고 위치를 알립니다.
    await user.click(screen.getByRole('button', { name: '이미지 4: 사진 4' }));
    expect(screen.getByRole('img', { name: '쌍수도 상품 사진 4' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('4 / 5: 사진 4');

    // 마지막 장에서 다음을 누르면 처음으로 돌아갑니다.
    await user.click(screen.getByRole('button', { name: '이미지 5: 사진 5' }));
    await user.click(screen.getByRole('button', { name: '다음 이미지' }));
    expect(screen.getByRole('status')).toHaveTextContent('1 / 5: 사진 1');
  });

  it('어드민에서 올린 사진은 폴더 사진 뒤에 붙고, 폴더 사진이 없는 도검에서는 그 사진만 보여 준다', () => {
    const images = [{ url: '/api/images/a', alt: '칼날을 가까이 찍은 사진' }];
    const { unmount } = renderWithProviders(
      <SwordGallery sword={{ ...photoSword, images }} reliefLabel="쌍수도 부조 일러스트" />,
    );
    expect(screen.getByRole('button', { name: '이미지 6: 사진 6' })).toBeInTheDocument();
    unmount();

    renderWithProviders(<SwordGallery sword={{ ...reliefSword, images }} reliefLabel="부조 일러스트" />);
    // 부조 다섯 시점 대신 올린 사진 한 장만 있고, 어드민이 적은 대체 텍스트를 씁니다.
    expect(screen.getByRole('img', { name: '칼날을 가까이 찍은 사진' })).toHaveAttribute('src', '/api/images/a');
    expect(screen.getByRole('status')).toHaveTextContent('1 / 1: 사진 1');
  });

  it('사진이 없는 도검은 부조 다섯 시점을 그대로 보여 준다', () => {
    renderWithProviders(<SwordGallery sword={reliefSword} reliefLabel="부조 일러스트" />);
    expect(screen.getByRole('img', { name: '부조 일러스트 (전체 모습)' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('1 / 5: 전체 모습');
  });
});
