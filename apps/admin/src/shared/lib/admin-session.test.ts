import { getAdminToken, setAdminToken, subscribeAdminToken } from './admin-session';

describe('어드민 세션 토큰', () => {
  afterEach(() => {
    setAdminToken(null);
    vi.restoreAllMocks();
  });

  it('저장하고 읽고 지우며, 바뀔 때마다 구독자에게 알린다', () => {
    const listener = vi.fn();
    const unsubscribe = subscribeAdminToken(listener);
    setAdminToken('demo-token');
    expect(getAdminToken()).toBe('demo-token');
    setAdminToken(null);
    expect(getAdminToken()).toBeNull();
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
    setAdminToken('again');
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('다른 탭에서 같은 키를 바꾸거나 저장소를 비우면 알리고, 다른 키는 무시한다', () => {
    const listener = vi.fn();
    const unsubscribe = subscribeAdminToken(listener);
    window.dispatchEvent(new StorageEvent('storage', { key: 'snb-admin-session-v1' }));
    window.dispatchEvent(new StorageEvent('storage', { key: null }));
    window.dispatchEvent(new StorageEvent('storage', { key: 'other' }));
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
    window.dispatchEvent(new StorageEvent('storage', { key: null }));
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('저장소를 쓸 수 없으면 로그인하지 않은 것으로 보고, 저장하다 실패해도 던지지 않는다', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    expect(getAdminToken()).toBeNull();
    expect(() => setAdminToken('demo-token')).not.toThrow();
  });
});
