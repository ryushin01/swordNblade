import { describe, expect, it } from 'vitest';

import { parseGlb } from './parse-gltf';

/** 삼각형 하나(재질 색 지정)를 담은 가장 작은 GLB를 만듭니다. */
function tinyGlb({ indexed }: { indexed: boolean }): ArrayBuffer {
  const positions = new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]);
  const indices = new Uint16Array([0, 1, 2, 0]); // 4바이트 정렬을 맞추려고 하나를 덧붙임
  const binBytes = new Uint8Array(positions.byteLength + (indexed ? indices.byteLength : 0));
  binBytes.set(new Uint8Array(positions.buffer), 0);
  if (indexed) binBytes.set(new Uint8Array(indices.buffer), positions.byteLength);
  const json = {
    asset: { version: '2.0' },
    buffers: [{ byteLength: binBytes.byteLength }],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: positions.byteLength },
      ...(indexed ? [{ buffer: 0, byteOffset: positions.byteLength, byteLength: 6 }] : []),
    ],
    accessors: [
      { bufferView: 0, componentType: 5126, count: 3, type: 'VEC3' },
      ...(indexed ? [{ bufferView: 1, componentType: 5123, count: 3, type: 'SCALAR' }] : []),
    ],
    materials: [
      { pbrMetallicRoughness: { baseColorFactor: [0.2, 0.4, 0.6, 1], metallicFactor: 0.5, roughnessFactor: 0.7 } },
    ],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 }, ...(indexed ? { indices: 1 } : {}), material: 0 }] }],
  };
  let jsonText = JSON.stringify(json);
  while (jsonText.length % 4) jsonText += ' ';
  const jsonBytes = new TextEncoder().encode(jsonText);
  const total = 12 + 8 + jsonBytes.length + 8 + binBytes.length;
  const out = new ArrayBuffer(total);
  const view = new DataView(out);
  view.setUint32(0, 0x46546c67, true);
  view.setUint32(4, 2, true);
  view.setUint32(8, total, true);
  view.setUint32(12, jsonBytes.length, true);
  view.setUint32(16, 0x4e4f534a, true);
  new Uint8Array(out, 20, jsonBytes.length).set(jsonBytes);
  const binStart = 20 + jsonBytes.length;
  view.setUint32(binStart, binBytes.length, true);
  view.setUint32(binStart + 4, 0x004e4942, true);
  new Uint8Array(out, binStart + 8, binBytes.length).set(binBytes);
  return out;
}

describe('parseGlb', () => {
  it.each([true, false])('삼각형과 재질 색을 읽는다(인덱스 %s)', (indexed) => {
    const mesh = parseGlb(tinyGlb({ indexed }));
    expect(Array.from(mesh.positions)).toEqual([0, 0, 0, 1, 0, 0, 0, 1, 0]);
    expect(Array.from(mesh.colors.slice(0, 3))).toEqual([0.2, 0.4, 0.6].map((v) => Math.fround(v)));
    expect(Array.from(mesh.materials.slice(0, 2))).toEqual([0.5, 0.7].map((v) => Math.fround(v)));
    // 법선이 없으면 면 법선(+z)을 씁니다.
    expect(Array.from(mesh.normals.slice(0, 3))).toEqual([0, 0, 1]);
  });

  it('GLB가 아니면 오류를 낸다', () => {
    expect(() => parseGlb(new ArrayBuffer(32))).toThrow('GLB 파일이 아닙니다.');
  });
});
