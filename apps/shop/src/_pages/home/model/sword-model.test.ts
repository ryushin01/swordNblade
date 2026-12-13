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
import { DEFAULT_SWORD_MODEL_URL, loadSwordModel, SWORD_MODEL_HEIGHT } from './sword-model';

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
    expect(DEFAULT_SWORD_MODEL_URL).toBe('/models/excalibur-fgo/excalibur-fgo.gltf');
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

// 기본 모델 폴더의 파일 요청에 실제 파일로 답하는 핸들러입니다(그림은 404).
const serveDefault = () =>
  mock.get('*/models/excalibur-fgo/:file', ({ params }) => {
    const file = String(params.file);
    if (file.endsWith('.jpg')) return new HttpResponse(null, { status: 404 });
    return new HttpResponse(readFileSync(join(modelDir, file)), {
      headers: { 'Content-Type': 'application/octet-stream' },
    });
  });

/**
 * 삼각형 하나와 그 안에 든 그림(바탕색)이 있는 가장 작은 .glb를 만듭니다.
 * 머리(12바이트) → JSON 조각 → BIN 조각 순서이고, 조각 길이는 4의 배수로 채웁니다.
 */
function buildTinyGlb(): ArrayBuffer {
  // 꼭짓점 3개(x·y·z)와 텍스처 좌표 3개(u·v), 그리고 4바이트짜리 가짜 그림입니다.
  const positions = new Float32Array([0, 0, 0, 0.1, 0, 0, 0, 1, 0]);
  const uvs = new Float32Array([0, 0, 1, 0, 0, 1]);
  const image = new Uint8Array([0x89, 0x50, 0x4e, 0x47]);
  const bin = new Uint8Array(64);
  bin.set(new Uint8Array(positions.buffer), 0);
  bin.set(new Uint8Array(uvs.buffer), 36);
  bin.set(image, 60);
  const json = {
    asset: { version: '2.0' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0, TEXCOORD_0: 1 }, material: 0 }] }],
    accessors: [
      { bufferView: 0, componentType: 5126, count: 3, type: 'VEC3' },
      { bufferView: 1, componentType: 5126, count: 3, type: 'VEC2' },
    ],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: 36 },
      { buffer: 0, byteOffset: 36, byteLength: 24 },
      { buffer: 0, byteOffset: 60, byteLength: 4 },
    ],
    buffers: [{ byteLength: 64 }],
    materials: [{ pbrMetallicRoughness: { baseColorTexture: { index: 0 } } }],
    textures: [{ source: 0 }],
    images: [{ bufferView: 2, mimeType: 'image/png' }],
  };
  // JSON 조각은 공백(0x20)으로 4바이트 경계까지 채웁니다.
  const rawJson = new TextEncoder().encode(JSON.stringify(json));
  const jsonBytes = new Uint8Array(Math.ceil(rawJson.length / 4) * 4).fill(0x20);
  jsonBytes.set(rawJson);
  const total = 12 + 8 + jsonBytes.length + 8 + bin.length;
  const out = new ArrayBuffer(total);
  const view = new DataView(out);
  view.setUint32(0, 0x46546c67, true);
  view.setUint32(4, 2, true);
  view.setUint32(8, total, true);
  view.setUint32(12, jsonBytes.length, true);
  view.setUint32(16, 0x4e4f534a, true);
  new Uint8Array(out, 20).set(jsonBytes);
  const binStart = 20 + jsonBytes.length;
  view.setUint32(binStart, bin.length, true);
  view.setUint32(binStart + 4, 0x004e4942, true);
  new Uint8Array(out, binStart + 8).set(bin);
  return out;
}

describe('loadSwordModel(교체 폴더 public/models/custom)', () => {
  it('교체 모델이 있으면 기본 모델보다 먼저 읽는다', async () => {
    // 교체 폴더에 기본 모델과 같은 파일을 둔 것처럼 답하고, 기본 모델 폴더는 막습니다.
    server.use(
      mock.get('*/models/custom/:file', ({ params }) => {
        const file = String(params.file);
        if (file.endsWith('.jpg')) return new HttpResponse(null, { status: 404 });
        return new HttpResponse(readFileSync(join(modelDir, file)), {
          headers: { 'Content-Type': 'application/octet-stream' },
        });
      }),
      mock.get('*/models/excalibur-fgo/*', () => new HttpResponse(null, { status: 404 })),
    );
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const mesh = await loadSwordModel(undefined, '/models/custom/excalibur-fgo.gltf');
    expect(warn).not.toHaveBeenCalled();
    expect(mesh.positions.length / 9).toBe(3954 / 3);
  });

  it('교체 모델이 망가졌으면 경고를 남기고 기본 모델로 돌아간다', async () => {
    server.use(
      mock.get('*/models/custom/broken.glb', () => HttpResponse.arrayBuffer(new ArrayBuffer(32))),
      serveDefault(),
    );
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const progress: number[] = [];
    const mesh = await loadSwordModel((ratio) => progress.push(ratio), '/models/custom/broken.glb');
    expect(warn).toHaveBeenCalledTimes(1);
    expect(mesh.positions.length / 9).toBe(3954 / 3);
    expect(progress.at(-1)).toBe(1);
  });

  it('.glb 안에 든 바탕색 그림을 꺼내 모델에 붙인다', async () => {
    server.use(mock.get('*/models/custom/tiny.glb', () => HttpResponse.arrayBuffer(buildTinyGlb())));
    // jsdom에는 그림 디코드 기능이 없어, 받은 Blob을 그대로 돌려주는 가짜로 바꿉니다.
    const decoded: Blob[] = [];
    vi.stubGlobal('createImageBitmap', async (blob: Blob) => {
      decoded.push(blob);
      return { width: 1, height: 1, close() {} };
    });
    try {
      const mesh = await loadSwordModel(undefined, '/models/custom/tiny.glb');
      expect(mesh.positions.length / 9).toBe(1);
      expect(mesh.textures?.baseColor).toBeDefined();
      expect(decoded[0]?.type).toBe('image/png');
      expect(decoded[0]?.size).toBe(4);
    } finally {
      vi.unstubAllGlobals();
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
