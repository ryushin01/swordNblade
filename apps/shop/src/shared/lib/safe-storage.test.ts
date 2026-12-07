// 테스트 대상입니다. createJSONStorage의 반환 타입이 undefined일 수 있어 아래에서 `?.`로 부릅니다.
import { safeJsonStorage } from './safe-storage';

describe('safeJsonStorage', () => {
  // vi.spyOn으로 바꾼 함수를 테스트마다 원래대로 되돌립니다.
  afterEach(() => vi.restoreAllMocks());

  it('저장하다 용량 초과가 나도 예외를 던지지 않는다', () => {
    // localStorage.setItem이 "용량 초과" 오류를 던지게 만듭니다.
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    // 오류가 밖으로 새지 않아야 합니다.
    expect(() => safeJsonStorage?.setItem('k', { state: {}, version: 0 })).not.toThrow();
  });

  it('깨진 JSON은 없는 것으로 본다', () => {
    // 일부러 깨진 JSON을 넣어 둡니다.
    localStorage.setItem('broken', '{oops');
    expect(safeJsonStorage?.getItem('broken')).toBeNull();
  });
});

describe('safeJsonStorage 오류 처리', () => {
  afterEach(() => vi.restoreAllMocks());

  it('맞는 JSON은 그대로 읽고, 지우기도 한다', () => {
    // 저장 → 읽기 → 지우기의 정상 흐름입니다.
    safeJsonStorage?.setItem('ok', { state: { n: 1 }, version: 0 });
    expect(safeJsonStorage?.getItem('ok')).toEqual({ state: { n: 1 }, version: 0 });
    safeJsonStorage?.removeItem('ok');
    expect(safeJsonStorage?.getItem('ok')).toBeNull();
  });

  it('읽다가 오류가 나면 없는 것으로 보고, 지우다 오류가 나도 던지지 않는다', () => {
    // 읽기가 막힌 브라우저를 흉내 냅니다.
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError');
    });
    expect(safeJsonStorage?.getItem('k')).toBeNull();
    // 지우기도 막혀 있는 경우입니다.
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError');
    });
    expect(() => safeJsonStorage?.removeItem('k')).not.toThrow();
  });

  it('깨진 JSON을 지우지 못해도 없는 것으로 본다', () => {
    localStorage.setItem('broken-2', '{oops');
    // 깨진 값을 지우려 해도 실패하는 경우입니다.
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError');
    });
    expect(safeJsonStorage?.getItem('broken-2')).toBeNull();
  });
});

describe('safeJsonStorage 저장소를 못 쓸 때', () => {
  // 모듈을 새로 불러오는 테스트라 끝나면 모듈 캐시도 비웁니다.
  afterEach(() => {
    vi.restoreAllMocks();
    vi.resetModules();
  });

  it('localStorage를 쓸 수 없으면 이 탭의 메모리에만 둔다', async () => {
    // localStorage에 쓸 수 없는 브라우저(사생활 보호 모드 등)를 흉내 냅니다.
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError');
    });
    // 저장소 선택은 모듈을 처음 읽을 때 정해지므로, 모듈을 새로 불러옵니다.
    vi.resetModules();
    const { safeJsonStorage: memoryOnly } = await import('./safe-storage');
    // 메모리에만 저장되고 localStorage에는 남지 않아야 합니다.
    memoryOnly?.setItem('m', { state: { n: 2 }, version: 0 });
    expect(memoryOnly?.getItem('m')).toEqual({ state: { n: 2 }, version: 0 });
    expect(localStorage.getItem('m')).toBeNull();
    memoryOnly?.removeItem('m');
    expect(memoryOnly?.getItem('m')).toBeNull();
  });
});
