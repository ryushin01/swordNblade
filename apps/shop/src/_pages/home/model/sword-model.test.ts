// MSW의 http를 mock이라는 이름으로 가져옵니다(테스트 대상이 쓰는 http와 헷갈리지 않게).
import { http as mock, HttpResponse } from 'msw';
// Node에서 요청을 가로채는 MSW 서버를 만듭니다.
import { setupServer } from 'msw/node';
// 저장소의 실제 모델 파일을 읽어 응답으로 돌려주려고 가져옵니다.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
// Vitest 함수를 직접 가져옵니다.
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

// 테스트 대상입니다.
import { loadSwordModel, SWORD_MODEL_HEIGHT, SWORD_MODEL_URL } from './sword-model';

// 모델 파일은 axios(jsdom에서는 XMLHttpRequest)로 받으므로, MSW가 XHR 요청을 가로채 저장소 파일을 돌려줍니다.
const server = setupServer();
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  server.resetHandlers();
  vi.restoreAllMocks();
});
afterAll(() => server.close());

// 모델 파일이 있는 폴더입니다.
const modelDir = join(process.cwd(), 'public/models/excalibur-fgo');

describe('loadSwordModel', () => {
  it('저장소의 모델 파일을 받아 칼끝이 위로 선 모델을 무대 크기에 맞춰 돌려준다', async () => {
    // 모델 폴더의 파일 요청에 실제 파일로 답합니다. 그림(.jpg)은 404로 답해 그림 없이도 되는지 봅니다.
    server.use(
      mock.get('*/models/excalibur-fgo/:file', ({ params }) => {
        const file = String(params.file);
        if (file.endsWith('.jpg')) return new HttpResponse(null, { status: 404 });
        const bytes = readFileSync(join(modelDir, file));
        return new HttpResponse(bytes, { headers: { 'Content-Type': 'application/octet-stream' } });
      }),
    );
    // 경고가 찍히는지 볼 수 있게 console.warn을 가짜로 바꿉니다.
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    // 진행률이 어떻게 불렸는지 모읍니다.
    const progress: number[] = [];
    const mesh = await loadSwordModel((ratio) => progress.push(ratio));
    expect(SWORD_MODEL_URL).not.toBeNull();
    // 실패 없이(경고 없이) 읽었어야 합니다.
    expect(warn).not.toHaveBeenCalled();
    // 직접 만든 검이 아니라 받은 모델(삼각형 3954/3개, 텍스처 좌표 포함)입니다. positions는 꼭짓점마다 x·y·z 3개, 삼각형마다 9개입니다.
    expect(mesh.positions.length / 9).toBe(3954 / 3);
    expect(mesh.uvs).toBeDefined();
    // 마지막 진행률은 1(100%)입니다.
    expect(progress.at(-1)).toBe(1);
    // 모든 꼭짓점의 y값을 모아, 세로 길이가 무대 크기와 같은지 봅니다.
    const ys = Array.from({ length: mesh.positions.length / 3 }, (_, i) => mesh.positions[i * 3 + 1]!);
    expect(Math.max(...ys) - Math.min(...ys)).toBeCloseTo(SWORD_MODEL_HEIGHT, 5);
  });

  it('모델 파일을 받지 못하면 직접 만든 검을 무대 크기에 맞춰 돌려준다', async () => {
    // 모든 모델 요청이 404로 실패하게 합니다.
    server.use(mock.get('*/models/*', () => new HttpResponse('없음', { status: 404 })));
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const progress: number[] = [];
    const mesh = await loadSwordModel((ratio) => progress.push(ratio));
    // 실패해도 진행률은 끝까지 가고,
    expect(progress.at(-1)).toBe(1);
    // 직접 만든 검이 삼각형 단위로(3의 배수) 만들어지며 법선·색·재질 배열의 길이가 맞습니다.
    const count = mesh.positions.length / 3;
    expect(count % 3).toBe(0);
    expect(mesh.normals).toHaveLength(mesh.positions.length);
    expect(mesh.colors).toHaveLength(mesh.positions.length);
    expect(mesh.materials).toHaveLength(count * 2);

    // 세로 길이가 무대 크기와 같고, 가운데가 원점에 옵니다.
    const ys = Array.from({ length: count }, (_, i) => mesh.positions[i * 3 + 1]!);
    expect(Math.max(...ys) - Math.min(...ys)).toBeCloseTo(SWORD_MODEL_HEIGHT, 5);
    expect(Math.max(...ys) + Math.min(...ys)).toBeCloseTo(0, 5);
    // 법선 벡터의 길이가 1인지 드문드문(97개마다) 확인합니다.
    for (let i = 0; i < count; i += 97) {
      const [x, y, z] = [mesh.normals[i * 3]!, mesh.normals[i * 3 + 1]!, mesh.normals[i * 3 + 2]!];
      expect(Math.hypot(x, y, z)).toBeCloseTo(1, 4);
    }
  });
});

describe('Excalibur(FGO) 모델 파일', () => {
  it('저장소의 .gltf+.bin을 읽어 삼각형과 텍스처 좌표를 만들고, 그림 경로를 알려 준다', async () => {
    // 이 테스트에서만 쓰는 모듈은 필요할 때 불러옵니다.
    const { existsSync, readFileSync } = await import('node:fs');
    const { join } = await import('node:path');
    const { alignSwordUp } = await import('../lib/mesh');
    const { gltfBufferUris, gltfTextureUris, parseGltfText } = await import('../lib/parse-gltf');
    const dir = join(process.cwd(), 'public/models/excalibur-fgo');
    // .gltf(JSON 글자)를 읽고, 그 안에 적힌 .bin 파일들을 읽어 ArrayBuffer로 바꿉니다.
    const text = readFileSync(join(dir, 'excalibur-fgo.gltf'), 'utf8');
    const buffers = gltfBufferUris(text).map((uri) => {
      const bytes = readFileSync(join(dir, uri));
      return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    });
    // 해석한 결과의 삼각형 수와 텍스처 좌표 수를 확인합니다.
    const mesh = parseGltfText(text, buffers);
    expect(mesh.positions.length / 9).toBe(3954 / 3);
    expect(mesh.uvs?.length).toBe((mesh.positions.length / 3) * 2);
    // 그림 파일 이름을 알려 주고, 그 파일들이 실제로 있는지 봅니다.
    expect(gltfTextureUris(text)).toEqual({ baseColor: 'baseColor.jpg', metalRough: 'metallicRoughness.jpg' });
    for (const uri of Object.values(gltfTextureUris(text))) expect(existsSync(join(dir, uri))).toBe(true);

    // 방향을 맞추면 칼 길이가 Y축, 칼끝이 위(날밑은 아래쪽)에 옵니다.
    const upright = alignSwordUp(mesh);
    const ys = Array.from({ length: upright.positions.length / 3 }, (_, i) => upright.positions[i * 3 + 1]!);
    const xs = Array.from({ length: upright.positions.length / 3 }, (_, i) => upright.positions[i * 3]!);
    const span = (values: number[]) => Math.max(...values) - Math.min(...values);
    // 세로 길이가 가로 폭의 3배보다 깁니다(세로로 서 있음).
    expect(span(ys)).toBeGreaterThan(span(xs) * 3);
    // 가장 넓은 곳(날밑)의 높이를 찾습니다.
    let widestAt = 0;
    let widest = -1;
    ys.forEach((y, i) => {
      const r = Math.hypot(xs[i]!, upright.positions[i * 3 + 2]!);
      if (r > widest) [widest, widestAt] = [r, y];
    });
    // 날밑이 가운데보다 아래에 있으면 칼끝이 위입니다.
    const mid = (Math.max(...ys) + Math.min(...ys)) / 2;
    expect(widestAt).toBeLessThan(mid);
  });
});
