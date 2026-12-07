// 테스트 대상입니다.
import { resizeAvatar } from './resize-avatar';

/**
 * jsdom(가짜 브라우저)에는 이미지 디코딩과 캔버스 그리기가 없으므로, 브라우저가 주는 값을 흉내 내 "자르는 위치와 결과"만 봅니다.
 * 캔버스 함수는 타입 단언 없이 바꾸려고 defineProperty로 덮었다가 되돌립니다.
 */
function fakeCanvas(context: unknown, blob: Blob | null) {
  // 모든 캔버스 요소가 공유하는 원형(prototype)입니다. 여기를 바꾸면 새로 만드는 캔버스에도 적용됩니다.
  const proto = HTMLCanvasElement.prototype;
  // 되돌릴 수 있게 원래 정의를 보관합니다.
  const original = {
    getContext: Object.getOwnPropertyDescriptor(proto, 'getContext'),
    toBlob: Object.getOwnPropertyDescriptor(proto, 'toBlob'),
  };
  // toBlob이 어떤 인자로 불렸는지 기록합니다.
  const calls: unknown[][] = [];
  // getContext가 우리가 준 가짜 그리기 도구(context)를 돌려주게 합니다.
  Object.defineProperty(proto, 'getContext', { configurable: true, value: () => context });
  // toBlob이 인자를 기록하고, 준비한 결과(blob)를 바로 콜백에 넘기게 합니다.
  Object.defineProperty(proto, 'toBlob', {
    configurable: true,
    value: (callback: (value: Blob | null) => void, ...args: unknown[]) => {
      calls.push(args);
      callback(blob);
    },
  });
  return {
    toBlobCalls: calls,
    // 테스트가 끝나면 원래 함수로 되돌립니다.
    restore: () => {
      if (original.getContext) Object.defineProperty(proto, 'getContext', original.getContext);
      if (original.toBlob) Object.defineProperty(proto, 'toBlob', original.toBlob);
    },
  };
}

describe('resizeAvatar', () => {
  // 테스트에 쓸 가짜 원본 파일입니다.
  const file = new File(['raw'], 'me.png', { type: 'image/png' });
  // 테스트마다 바뀌는 "되돌리기" 함수입니다. 기본은 아무것도 하지 않습니다.
  let restore = () => {};

  // 캔버스와 전역 함수를 원래대로 되돌립니다.
  afterEach(() => {
    restore();
    vi.unstubAllGlobals();
  });

  it('가운데 정사각형을 잘라 256px JPEG(품질 0.85)로 줄인다', async () => {
    // 비트맵 메모리를 돌려주는지 확인할 가짜 함수입니다.
    const close = vi.fn();
    // 가로 400·세로 300짜리 이미지가 해석된 것처럼 꾸밉니다.
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width: 400, height: 300, close }));
    const drawImage = vi.fn();
    // 캔버스가 만들어 줄 결과물입니다.
    const jpeg = new Blob(['jpeg'], { type: 'image/jpeg' });
    const canvas = fakeCanvas({ drawImage }, jpeg);
    restore = canvas.restore;

    // 줄인 결과물이 그대로 돌아오는지 봅니다.
    await expect(resizeAvatar(file)).resolves.toBe(jpeg);
    // 가로 400·세로 300이면 가운데 300×300(왼쪽 50px 띄움)을 256×256으로 그립니다.
    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 50, 0, 300, 300, 0, 0, 256, 256);
    // JPEG, 품질 0.85로 요청했는지 봅니다.
    expect(canvas.toBlobCalls).toEqual([['image/jpeg', 0.85]]);
    expect(close).toHaveBeenCalled();
  });

  it('줄인 결과를 만들지 못하면 원본을 돌려준다', async () => {
    // 그리기 도구도 결과물도 없는 경우(null)입니다.
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width: 10, height: 10, close: vi.fn() }));
    restore = fakeCanvas(null, null).restore;
    await expect(resizeAvatar(file)).resolves.toBe(file);
  });

  it('이미지를 읽지 못하면 원본을 돌려준다', async () => {
    // 이미지 해석 자체가 실패하는 경우입니다.
    vi.stubGlobal('createImageBitmap', vi.fn().mockRejectedValue(new Error('decode')));
    await expect(resizeAvatar(file)).resolves.toBe(file);
  });
});
