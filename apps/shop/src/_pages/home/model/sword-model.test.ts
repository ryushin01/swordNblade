import { http as mock, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { loadSwordModel, SWORD_MODEL_HEIGHT, SWORD_MODEL_URL } from './sword-model';

// 모델 파일은 axios(jsdom에서는 XMLHttpRequest)로 받으므로, MSW가 XHR 요청을 가로채 저장소 파일을 돌려줍니다.
const server = setupServer();
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  server.resetHandlers();
  vi.restoreAllMocks();
});
afterAll(() => server.close());

const modelDir = join(process.cwd(), 'public/models/excalibur-fgo');

describe('loadSwordModel', () => {
  it('저장소의 모델 파일을 받아 칼끝이 위로 선 모델을 무대 크기에 맞춰 돌려준다', async () => {
    server.use(
      mock.get('*/models/excalibur-fgo/:file', ({ params }) => {
        const file = String(params.file);
        if (file.endsWith('.jpg')) return new HttpResponse(null, { status: 404 });
        const bytes = readFileSync(join(modelDir, file));
        return new HttpResponse(bytes, { headers: { 'Content-Type': 'application/octet-stream' } });
      }),
    );
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const progress: number[] = [];
    const mesh = await loadSwordModel((ratio) => progress.push(ratio));
    expect(SWORD_MODEL_URL).not.toBeNull();
    expect(warn).not.toHaveBeenCalled();
    // 직접 만든 검이 아니라 받은 모델(삼각형 3954/3개, 텍스처 좌표 포함)이다.
    expect(mesh.positions.length / 9).toBe(3954 / 3);
    expect(mesh.uvs).toBeDefined();
    expect(progress.at(-1)).toBe(1);
    const ys = Array.from({ length: mesh.positions.length / 3 }, (_, i) => mesh.positions[i * 3 + 1]!);
    expect(Math.max(...ys) - Math.min(...ys)).toBeCloseTo(SWORD_MODEL_HEIGHT, 5);
  });

  it('모델 파일을 받지 못하면 직접 만든 검을 무대 크기에 맞춰 돌려준다', async () => {
    server.use(mock.get('*/models/*', () => new HttpResponse('없음', { status: 404 })));
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const progress: number[] = [];
    const mesh = await loadSwordModel((ratio) => progress.push(ratio));
    expect(progress.at(-1)).toBe(1);
    const count = mesh.positions.length / 3;
    expect(count % 3).toBe(0);
    expect(mesh.normals).toHaveLength(mesh.positions.length);
    expect(mesh.colors).toHaveLength(mesh.positions.length);
    expect(mesh.materials).toHaveLength(count * 2);

    const ys = Array.from({ length: count }, (_, i) => mesh.positions[i * 3 + 1]!);
    expect(Math.max(...ys) - Math.min(...ys)).toBeCloseTo(SWORD_MODEL_HEIGHT, 5);
    expect(Math.max(...ys) + Math.min(...ys)).toBeCloseTo(0, 5);
    for (let i = 0; i < count; i += 97) {
      const [x, y, z] = [mesh.normals[i * 3]!, mesh.normals[i * 3 + 1]!, mesh.normals[i * 3 + 2]!];
      expect(Math.hypot(x, y, z)).toBeCloseTo(1, 4);
    }
  });
});

describe('Excalibur(FGO) 모델 파일', () => {
  it('저장소의 .gltf+.bin을 읽어 삼각형과 텍스처 좌표를 만들고, 그림 경로를 알려 준다', async () => {
    const { existsSync, readFileSync } = await import('node:fs');
    const { join } = await import('node:path');
    const { alignSwordUp } = await import('../lib/mesh');
    const { gltfBufferUris, gltfTextureUris, parseGltfText } = await import('../lib/parse-gltf');
    const dir = join(process.cwd(), 'public/models/excalibur-fgo');
    const text = readFileSync(join(dir, 'excalibur-fgo.gltf'), 'utf8');
    const buffers = gltfBufferUris(text).map((uri) => {
      const bytes = readFileSync(join(dir, uri));
      return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    });
    const mesh = parseGltfText(text, buffers);
    expect(mesh.positions.length / 9).toBe(3954 / 3);
    expect(mesh.uvs?.length).toBe((mesh.positions.length / 3) * 2);
    expect(gltfTextureUris(text)).toEqual({ baseColor: 'baseColor.jpg', metalRough: 'metallicRoughness.jpg' });
    for (const uri of Object.values(gltfTextureUris(text))) expect(existsSync(join(dir, uri))).toBe(true);

    // 방향을 맞추면 칼 길이가 Y축, 칼끝이 위(날밑은 아래쪽)에 온다.
    const upright = alignSwordUp(mesh);
    const ys = Array.from({ length: upright.positions.length / 3 }, (_, i) => upright.positions[i * 3 + 1]!);
    const xs = Array.from({ length: upright.positions.length / 3 }, (_, i) => upright.positions[i * 3]!);
    const span = (values: number[]) => Math.max(...values) - Math.min(...values);
    expect(span(ys)).toBeGreaterThan(span(xs) * 3);
    let widestAt = 0;
    let widest = -1;
    ys.forEach((y, i) => {
      const r = Math.hypot(xs[i]!, upright.positions[i * 3 + 2]!);
      if (r > widest) [widest, widestAt] = [r, y];
    });
    const mid = (Math.max(...ys) + Math.min(...ys)) / 2;
    expect(widestAt).toBeLessThan(mid);
  });
});
