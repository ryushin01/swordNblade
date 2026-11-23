import { describe, expect, it, vi } from 'vitest';

import { loadSwordModel, SWORD_MODEL_HEIGHT } from './sword-model';

describe('loadSwordModel', () => {
  it('모델 파일을 받지 못하면 직접 만든 검을 무대 크기에 맞춰 돌려준다', async () => {
    vi.stubGlobal('fetch', () => Promise.resolve(new Response('없음', { status: 404 })));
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

describe('Excalibur 모델 파일', () => {
  it('저장소의 .gltf+.bin을 읽어 반투명 빛무리를 뺀 삼각형을 만든다', async () => {
    const { readFileSync } = await import('node:fs');
    const { join } = await import('node:path');
    const { gltfBufferUris, parseGltfText } = await import('../lib/parse-gltf');
    const dir = join(process.cwd(), 'public/models');
    const text = readFileSync(join(dir, 'excalibur.gltf'), 'utf8');
    const buffers = gltfBufferUris(text).map((uri) => {
      const bytes = readFileSync(join(dir, uri));
      return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    });
    const mesh = parseGltfText(text, buffers);
    // 칼 3개 메시의 삼각형(2724+180+201)/3 개. 반투명 메시(2565/3개)는 그리지 않습니다.
    expect(mesh.positions.length / 9).toBe((2724 + 180 + 201) / 3);
  });
});
