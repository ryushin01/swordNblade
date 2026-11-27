import { resizeAvatar } from './resize-avatar';

/**
 * jsdom에는 이미지 디코딩과 캔버스 그리기가 없으므로, 브라우저가 주는 값을 흉내 내 자르는 위치와 결과만 봅니다.
 * 캔버스 함수는 타입 단언 없이 바꾸려고 defineProperty로 덮었다가 되돌립니다.
 */
function fakeCanvas(context: unknown, blob: Blob | null) {
  const proto = HTMLCanvasElement.prototype;
  const original = {
    getContext: Object.getOwnPropertyDescriptor(proto, 'getContext'),
    toBlob: Object.getOwnPropertyDescriptor(proto, 'toBlob'),
  };
  const calls: unknown[][] = [];
  Object.defineProperty(proto, 'getContext', { configurable: true, value: () => context });
  Object.defineProperty(proto, 'toBlob', {
    configurable: true,
    value: (callback: (value: Blob | null) => void, ...args: unknown[]) => {
      calls.push(args);
      callback(blob);
    },
  });
  return {
    toBlobCalls: calls,
    restore: () => {
      if (original.getContext) Object.defineProperty(proto, 'getContext', original.getContext);
      if (original.toBlob) Object.defineProperty(proto, 'toBlob', original.toBlob);
    },
  };
}

describe('resizeAvatar', () => {
  const file = new File(['raw'], 'me.png', { type: 'image/png' });
  let restore = () => {};

  afterEach(() => {
    restore();
    vi.unstubAllGlobals();
  });

  it('가운데 정사각형을 잘라 256px JPEG(품질 0.85)로 줄인다', async () => {
    const close = vi.fn();
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width: 400, height: 300, close }));
    const drawImage = vi.fn();
    const jpeg = new Blob(['jpeg'], { type: 'image/jpeg' });
    const canvas = fakeCanvas({ drawImage }, jpeg);
    restore = canvas.restore;

    await expect(resizeAvatar(file)).resolves.toBe(jpeg);
    // 가로 400·세로 300이면 가운데 300×300(왼쪽 50px 띄움)을 256×256으로 그립니다.
    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 50, 0, 300, 300, 0, 0, 256, 256);
    expect(canvas.toBlobCalls).toEqual([['image/jpeg', 0.85]]);
    expect(close).toHaveBeenCalled();
  });

  it('줄인 결과를 만들지 못하면 원본을 돌려준다', async () => {
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width: 10, height: 10, close: vi.fn() }));
    restore = fakeCanvas(null, null).restore;
    await expect(resizeAvatar(file)).resolves.toBe(file);
  });

  it('이미지를 읽지 못하면 원본을 돌려준다', async () => {
    vi.stubGlobal('createImageBitmap', vi.fn().mockRejectedValue(new Error('decode')));
    await expect(resizeAvatar(file)).resolves.toBe(file);
  });
});
