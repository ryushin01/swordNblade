// 테스트용 질의를 만들려고 가져옵니다.
import { useQuery } from '@tanstack/react-query';
// act: React 바깥에서 일어난 일을 화면에 반영, waitFor: 조건이 맞을 때까지 기다리기.
import { act, render, screen, waitFor } from '@testing-library/react';
// Vitest 함수를 직접 가져옵니다.
import { describe, expect, it, vi } from 'vitest';

// Mock 데이터 저장소 키를 가져옵니다.
import { SITE } from '@/shared/config';

// 테스트 대상입니다.
import { Providers } from './providers';

// 받은 값을 글자로 보여 주는 작은 컴포넌트입니다. load가 몇 번 불렸는지로 "다시 받았는지"를 봅니다.
function Probe({ load }: { load: () => Promise<number> }) {
  const { data } = useQuery({ queryKey: ['probe'], queryFn: load });
  return <p>{`value ${data ?? '-'}`}</p>;
}

describe('Providers', () => {
  it('다른 탭이 Mock 데이터를 바꾸면 띄워 둔 쿼리를 다시 받고, 다른 키는 무시한다', async () => {
    // 부를 때마다 1, 2, 3…을 돌려주는 가짜 요청입니다.
    let calls = 0;
    const load = vi.fn(async () => ++calls);
    render(
      <Providers>
        <Probe load={load} />
      </Providers>,
    );
    // 처음 한 번 받아 'value 1'이 보입니다.
    await waitFor(() => expect(screen.getByText('value 1')).toBeInTheDocument());

    // 장바구니 키가 바뀐 것은 Mock 데이터와 상관없으므로 다시 받지 않아야 합니다.
    act(() => void window.dispatchEvent(new StorageEvent('storage', { key: 'snb-cart-v1' })));
    // Mock 데이터 키가 바뀌면 다시 받아야 합니다.
    act(() => void window.dispatchEvent(new StorageEvent('storage', { key: SITE.mockStorageKey })));
    // 다시 받아 'value 2'가 되고, 요청은 모두 두 번입니다.
    await waitFor(() => expect(screen.getByText('value 2')).toBeInTheDocument());
    expect(load).toHaveBeenCalledTimes(2);
  });
});
