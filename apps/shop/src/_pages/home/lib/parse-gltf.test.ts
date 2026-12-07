// Vitest 함수를 직접 가져옵니다.
import { describe, expect, it } from 'vitest';

// 테스트 대상입니다.
import { parseGlb } from './parse-gltf';

/**
 * 삼각형 하나(재질 색 지정)를 담은 가장 작은 GLB 파일을 메모리에서 만듭니다. 실제 파일 없이 형식 해석을 확인하려고 씁니다.
 */
function tinyGlb({ indexed }: { indexed: boolean }): ArrayBuffer {
  // 꼭짓점 세 개의 위치입니다.
  const positions = new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]);
  const indices = new Uint16Array([0, 1, 2, 0]); // 4바이트 정렬을 맞추려고 하나를 덧붙임
  // 바이너리 덩어리에 위치(와 인덱스)를 이어 붙입니다.
  const binBytes = new Uint8Array(positions.byteLength + (indexed ? indices.byteLength : 0));
  binBytes.set(new Uint8Array(positions.buffer), 0);
  if (indexed) binBytes.set(new Uint8Array(indices.buffer), positions.byteLength);
  // GLB 안의 JSON 부분입니다. 버퍼·뷰·접근자·재질·메시를 glTF 규격대로 적습니다.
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
  // JSON 글자 길이를 4의 배수로 맞춥니다(GLB 규격).
  let jsonText = JSON.stringify(json);
  while (jsonText.length % 4) jsonText += ' ';
  const jsonBytes = new TextEncoder().encode(jsonText);
  // 전체 길이 = 머리 12바이트 + JSON 조각(머리 8 + 내용) + 바이너리 조각(머리 8 + 내용).
  const total = 12 + 8 + jsonBytes.length + 8 + binBytes.length;
  const out = new ArrayBuffer(total);
  const view = new DataView(out);
  // 파일 머리: 'glTF' 표식, 버전 2, 전체 길이입니다. true는 리틀 엔디언(작은 자리부터)입니다.
  view.setUint32(0, 0x46546c67, true);
  view.setUint32(4, 2, true);
  view.setUint32(8, total, true);
  // JSON 조각의 길이와 종류('JSON'), 내용입니다.
  view.setUint32(12, jsonBytes.length, true);
  view.setUint32(16, 0x4e4f534a, true);
  new Uint8Array(out, 20, jsonBytes.length).set(jsonBytes);
  const binStart = 20 + jsonBytes.length;
  // 바이너리 조각의 길이와 종류('BIN'), 내용입니다.
  view.setUint32(binStart, binBytes.length, true);
  view.setUint32(binStart + 4, 0x004e4942, true);
  new Uint8Array(out, binStart + 8, binBytes.length).set(binBytes);
  return out;
}

describe('parseGlb', () => {
  // 인덱스가 있는 경우와 없는 경우를 모두 돌려 봅니다.
  it.each([true, false])('삼각형과 재질 색을 읽는다(인덱스 %s)', (indexed) => {
    const mesh = parseGlb(tinyGlb({ indexed }));
    // 위치·색·재질을 그대로 읽어야 합니다. Math.fround는 32비트 실수로 반올림한 값입니다(Float32Array에 들어간 값과 비교하려고).
    expect(Array.from(mesh.positions)).toEqual([0, 0, 0, 1, 0, 0, 0, 1, 0]);
    expect(Array.from(mesh.colors.slice(0, 3))).toEqual([0.2, 0.4, 0.6].map((v) => Math.fround(v)));
    expect(Array.from(mesh.materials.slice(0, 2))).toEqual([0.5, 0.7].map((v) => Math.fround(v)));
    // 법선이 없으면 면 법선(+z)을 씁니다.
    expect(Array.from(mesh.normals.slice(0, 3))).toEqual([0, 0, 1]);
  });

  it('GLB가 아니면 오류를 낸다', () => {
    // 표식이 없는 빈 버퍼는 GLB가 아니라고 알립니다.
    expect(() => parseGlb(new ArrayBuffer(32))).toThrow('GLB 파일이 아닙니다.');
  });
});
