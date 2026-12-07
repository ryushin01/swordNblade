// Vitest 함수를 직접 가져옵니다.
import { afterEach, describe, expect, it } from 'vitest';

// 저장소 키를 가져옵니다.
import { SITE } from '@/shared/config';

// 테스트 대상입니다.
import { useSessionStore } from './store';

describe('session store', () => {
  // 테스트마다 저장값과 상태를 비웁니다.
  afterEach(() => {
    localStorage.clear();
    useSessionStore.setState({ token: null });
  });

  it('저장된 토큰을 되살린다', async () => {
    // zustand persist가 저장하는 모양({ state, version })으로 토큰을 넣어 둡니다.
    localStorage.setItem(SITE.sessionStorageKey, JSON.stringify({ state: { token: 'abc' }, version: 0 }));
    // 저장값을 다시 불러옵니다.
    await useSessionStore.persist.rehydrate();
    expect(useSessionStore.getState().token).toBe('abc');
  });

  it('저장값이 없어지면(다른 탭이 저장소를 비움) 로그아웃 상태가 된다', async () => {
    // 로그인된 상태에서,
    useSessionStore.setState({ token: 'abc' });
    // 다른 탭이 저장값을 지웠다고 가정합니다.
    localStorage.removeItem(SITE.sessionStorageKey);
    await useSessionStore.persist.rehydrate();
    expect(useSessionStore.getState().token).toBeNull();
  });

  it('토큰 모양이 맞지 않으면 로그아웃 상태로 본다', async () => {
    // 토큰이 문자열이 아닌 깨진 저장값입니다.
    localStorage.setItem(SITE.sessionStorageKey, JSON.stringify({ state: { token: 42 }, version: 0 }));
    await useSessionStore.persist.rehydrate();
    expect(useSessionStore.getState().token).toBeNull();
  });
});
