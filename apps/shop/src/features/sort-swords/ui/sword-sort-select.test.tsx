// 화면에서 요소를 찾는 도구와 사용자 조작을 흉내 내는 도구입니다.
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

// 번역 제공자와 함께 그려 주는 도우미입니다.
import { renderWithProviders } from '@/shared/lib/test';

import { SwordSortSelect } from './sword-sort-select';

describe('SwordSortSelect', () => {
  it('레이블이 붙은 셀렉트로, 첫 선택지는 목록마다 다른 이름이고 나머지는 가격·길이 정렬이다', () => {
    renderWithProviders(<SwordSortSelect id="s" value="recommended" onChange={() => {}} defaultLabel="찜한 순" />);
    // 역할(combobox)과 레이블 이름으로 찾습니다. 화면 낭독기가 읽는 이름과 같습니다.
    const select = screen.getByRole('combobox', { name: '정렬' });
    expect(select).toHaveValue('recommended');
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      '찜한 순',
      '가격 낮은 순',
      '가격 높은 순',
      '길이 긴 순',
    ]);
  });

  it('고르면 고른 정렬 방식을 부모에 알린다', async () => {
    const onChange = vi.fn();
    renderWithProviders(<SwordSortSelect id="s" value="recommended" onChange={onChange} defaultLabel="찜한 순" />);
    await userEvent.selectOptions(screen.getByRole('combobox', { name: '정렬' }), '가격 높은 순');
    expect(onChange).toHaveBeenCalledWith('price-desc');
  });
});
