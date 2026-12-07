// 상품 읽기·저장·삭제·사진 올리기 훅 테스트입니다.
import { act, renderHook, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';

import { createMockServer } from '@snb/mocks/node';

import { createQueryWrapper } from '@/shared/lib/test';

import { uploadSwordImage, useDeleteSword, useSaveSword, useSword, useSwords } from './queries';

const SLOW = { timeout: 10_000 };

// Mock 서버를 켜고, 테스트마다 되돌리고, 끝나면 끕니다.
const { server, db } = createMockServer();
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  server.resetHandlers();
  db.reset();
});
afterAll(() => server.close());

// 시드 374점을 Mock 서버로 주고받아 부하가 큰 장비에서는 느리므로 넉넉히 기다립니다.
describe('어드민 상품 쿼리', { timeout: 30_000 }, () => {
  // 읽기와 수정 저장입니다.
  it('목록과 한 점을 받고, 고쳐 저장하면 알린 뒤 목록을 새로 받는다', async () => {
    const { wrapper } = createQueryWrapper();
    const onSuccess = vi.fn();
    const { result } = renderHook(
      () => ({ list: useSwords(), one: useSword('sw-002'), save: useSaveSword(onSuccess) }),
      { wrapper },
    );
    await waitFor(() => expect(result.current.list.data).toHaveLength(374), SLOW);
    await waitFor(() => expect(result.current.one.data?.name).toBe('환도'), SLOW);

    const hwando = result.current.one.data;
    if (!hwando) throw new Error('환도를 받지 못했습니다.');
    await act(() => result.current.save.mutateAsync({ ...hwando, price: 3_500_000 }));
    expect(await screen.findByText('상품을 저장했습니다.', {}, SLOW)).toBeInTheDocument();
    expect(onSuccess).toHaveBeenCalledWith(expect.objectContaining({ id: 'sw-002', price: 3_500_000 }));
    await waitFor(
      () => expect(result.current.list.data?.find((sword) => sword.id === 'sw-002')?.price).toBe(3_500_000),
      SLOW,
    );
  });

  // 새 상품 만들기와 삭제입니다.
  it('새 상품은 만들고, 지우면 목록에서 빠진다', async () => {
    const { wrapper } = createQueryWrapper();
    const { result } = renderHook(
      () => ({ list: useSwords(), one: useSword('sw-002'), save: useSaveSword(), remove: useDeleteSword() }),
      {
        wrapper,
      },
    );
    await waitFor(() => expect(result.current.one.data).toBeDefined(), SLOW);
    const hwando = result.current.one.data;
    if (!hwando) throw new Error('환도를 받지 못했습니다.');
    // id가 없으면 새로 만듭니다.
    const created = await act(() =>
      result.current.save.mutateAsync({ ...hwando, id: undefined, name: '시험 환도', slug: 'test-hwando' }),
    );
    expect(created.slug).toBe('test-hwando');
    await act(() => result.current.remove.mutateAsync(created.id));
    expect(await screen.findByText('상품을 삭제했습니다.', {}, SLOW)).toBeInTheDocument();
    await waitFor(() => expect(result.current.list.data?.some((sword) => sword.id === created.id)).toBe(false), SLOW);
  });

  // 실패했을 때 사용자에게 보이는 알림 문구를 확인합니다.
  it('저장이 실패하면 서버가 알린 까닭을, 응답이 없으면 다시 시도하라고 메시지로 보여 준다', async () => {
    server.use(
      http.delete('*/api/swords/sw-001', () =>
        HttpResponse.json({ message: '주문이 있는 상품입니다.' }, { status: 409 }),
      ),
      http.delete('*/api/swords/sw-002', () => HttpResponse.error()),
    );
    const { wrapper } = createQueryWrapper();
    const { result } = renderHook(() => useDeleteSword(), { wrapper });
    await act(async () => {
      await expect(result.current.mutateAsync('sw-001')).rejects.toMatchObject({ status: 409 });
    });
    expect(await screen.findByText('주문이 있는 상품입니다.', {}, SLOW)).toBeInTheDocument();
    await act(async () => {
      await expect(result.current.mutateAsync('sw-002')).rejects.toThrow();
    });
    expect(await screen.findByText('저장하지 못했습니다. 다시 시도해 주세요.', {}, SLOW)).toBeInTheDocument();
  });

  // 사진 올리기입니다.
  it('사진을 올리면 주소를 돌려받는다', async () => {
    server.use(http.post('*/api/images', () => HttpResponse.json({ url: '/api/images/photo-1' }, { status: 201 })));
    await expect(uploadSwordImage(new Blob(['jpeg'], { type: 'image/jpeg' }))).resolves.toBe('/api/images/photo-1');
  });
});
