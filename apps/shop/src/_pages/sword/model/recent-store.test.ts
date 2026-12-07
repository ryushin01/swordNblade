// 테스트 대상입니다.
import { pushRecent, useRecentStore } from './recent-store';

describe('pushRecent', () => {
  it('맨 앞에 넣고 중복을 없애며 개수를 제한한다', () => {
    // 이미 있던 'b'는 맨 앞으로 옮겨집니다.
    expect(pushRecent(['a', 'b'], 'b')).toEqual(['b', 'a']);
    // 최대 3개면 가장 오래된 'c'가 밀려납니다.
    expect(pushRecent(['a', 'b', 'c'], 'd', 3)).toEqual(['d', 'a', 'b']);
  });
});

describe('useRecentStore', () => {
  it('기록을 모두 지운다', () => {
    // 두 점을 기록한 뒤 모두 지웁니다.
    useRecentStore.getState().record('sw-001');
    useRecentStore.getState().record('sw-002');
    useRecentStore.getState().clear();
    expect(useRecentStore.getState().ids).toEqual([]);
  });
});
