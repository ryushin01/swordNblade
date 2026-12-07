// 사진 줄이기 테스트입니다.
import { fitWithin, resizeImage } from './resize-image';

// 크기 계산(순수 함수)입니다.
describe('fitWithin', () => {
  it('긴 변을 max에 맞추고 비율을 지킨다', () => {
    expect(fitWithin(4000, 3000, 1600)).toEqual({ width: 1600, height: 1200 });
    expect(fitWithin(1000, 3000, 1600)).toEqual({ width: 533, height: 1600 });
  });

  it('이미 작은 사진은 키우지 않는다', () => {
    expect(fitWithin(800, 600, 1600)).toEqual({ width: 800, height: 600 });
  });
});

/** 캔버스 함수를 타입 단언 없이 바꾸려고 defineProperty로 덮었다가 되돌립니다(jsdom에는 그리기가 없음). */
function fakeCanvas(context: unknown, blob: Blob | null) {
  const proto = HTMLCanvasElement.prototype;
  const original = {
    getContext: Object.getOwnPropertyDescriptor(proto, 'getContext'),
    toBlob: Object.getOwnPropertyDescriptor(proto, 'toBlob'),
  };
  Object.defineProperty(proto, 'getContext', { configurable: true, value: () => context });
  Object.defineProperty(proto, 'toBlob', {
    configurable: true,
    value: (callback: (value: Blob | null) => void) => callback(blob),
  });
  return () => {
    if (original.getContext) Object.defineProperty(proto, 'getContext', original.getContext);
    if (original.toBlob) Object.defineProperty(proto, 'toBlob', original.toBlob);
  };
}

// 실제 줄이기입니다. jsdom에는 캔버스 그리기가 없어 가짜로 바꿔 "어떻게 불렸는지"를 봅니다.
describe('resizeImage', () => {
  const file = new File(['raw'], 'photo.png', { type: 'image/png' });
  let restore = () => {};

  afterEach(() => {
    restore();
    vi.unstubAllGlobals();
  });

  it('긴 변을 1600px로 줄여 그린 JPEG를 돌려주고, 비트맵을 닫는다', async () => {
    const close = vi.fn();
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width: 3200, height: 1600, close }));
    const drawImage = vi.fn();
    const jpeg = new Blob(['jpeg'], { type: 'image/jpeg' });
    restore = fakeCanvas({ drawImage }, jpeg);
    await expect(resizeImage(file)).resolves.toBe(jpeg);
    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, 1600, 800);
    expect(close).toHaveBeenCalled();
  });

  it('그리지 못하거나 JPEG를 만들지 못하면 오류로 알린다(부르는 쪽이 원본을 올림)', async () => {
    const close = vi.fn();
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width: 10, height: 10, close }));
    restore = fakeCanvas(null, null);
    await expect(resizeImage(file)).rejects.toThrow('사진을 줄이지 못했습니다.');
    expect(close).toHaveBeenCalled();
    restore();
    restore = fakeCanvas({ drawImage: vi.fn() }, null);
    await expect(resizeImage(file)).rejects.toThrow('사진을 줄이지 못했습니다.');
  });
});
