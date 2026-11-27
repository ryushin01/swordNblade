import { safeJsonStorage } from './safe-storage';

describe('safeJsonStorage', () => {
  afterEach(() => vi.restoreAllMocks());

  it('저장하다 용량 초과가 나도 예외를 던지지 않는다', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    expect(() => safeJsonStorage?.setItem('k', { state: {}, version: 0 })).not.toThrow();
  });

  it('깨진 JSON은 없는 것으로 본다', () => {
    localStorage.setItem('broken', '{oops');
    expect(safeJsonStorage?.getItem('broken')).toBeNull();
  });
});

describe('safeJsonStorage 오류 처리', () => {
  afterEach(() => vi.restoreAllMocks());

  it('맞는 JSON은 그대로 읽고, 지우기도 한다', () => {
    safeJsonStorage?.setItem('ok', { state: { n: 1 }, version: 0 });
    expect(safeJsonStorage?.getItem('ok')).toEqual({ state: { n: 1 }, version: 0 });
    safeJsonStorage?.removeItem('ok');
    expect(safeJsonStorage?.getItem('ok')).toBeNull();
  });

  it('읽다가 오류가 나면 없는 것으로 보고, 지우다 오류가 나도 던지지 않는다', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError');
    });
    expect(safeJsonStorage?.getItem('k')).toBeNull();
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError');
    });
    expect(() => safeJsonStorage?.removeItem('k')).not.toThrow();
  });

  it('깨진 JSON을 지우지 못해도 없는 것으로 본다', () => {
    localStorage.setItem('broken-2', '{oops');
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError');
    });
    expect(safeJsonStorage?.getItem('broken-2')).toBeNull();
  });
});

describe('safeJsonStorage 저장소를 못 쓸 때', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.resetModules();
  });

  it('localStorage를 쓸 수 없으면 이 탭의 메모리에만 둔다', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError');
    });
    vi.resetModules();
    const { safeJsonStorage: memoryOnly } = await import('./safe-storage');
    memoryOnly?.setItem('m', { state: { n: 2 }, version: 0 });
    expect(memoryOnly?.getItem('m')).toEqual({ state: { n: 2 }, version: 0 });
    expect(localStorage.getItem('m')).toBeNull();
    memoryOnly?.removeItem('m');
    expect(memoryOnly?.getItem('m')).toBeNull();
  });
});
