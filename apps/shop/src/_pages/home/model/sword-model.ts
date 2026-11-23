import { fitMesh, type SwordMesh } from '../lib/mesh';
import { gltfBufferUris, parseGlb, parseGltfText } from '../lib/parse-gltf';
import { buildProceduralSword } from '../lib/procedural-sword';

/**
 * 첫 화면 3D 무대에 올릴 검 모델을 정하는 유일한 곳입니다.
 *
 * 지금은 "Excalibur"(MushyRoom, CC-BY-4.0, 출처는 README·바닥글·public/models/excalibur-LICENSE.txt)를 씁니다.
 * 다른 모델로 바꾸려면 .glb 또는 .gltf(+.bin)를 apps/shop/public/models/ 아래에 두고 아래 SWORD_MODEL_URL만 바꿉니다
 * (바꾼 모델의 저작자 표기도 함께). 파일은 같은 사이트에서 받으므로 인터넷이 끊겨도 동작하고, 받지 못하거나
 * 읽지 못하면 코드로 직접 모델링한 검(lib/procedural-sword.ts)으로 돌아갑니다. 읽는 범위는 lib/parse-gltf.ts에 있습니다.
 *
 * 모델의 칼끝이 어느 쪽이든 무대가 위로 세웁니다(SWORD_MODEL_TIP_UP이 false면 뒤집음).
 */
export const SWORD_MODEL_URL: string | null = '/models/excalibur.gltf';

/** 모델의 칼끝이 +Y(위)를 향하면 true, 반대(−Y)면 false. 지금 Excalibur 모델은 칼끝이 아래(−Y)를 향합니다. */
const SWORD_MODEL_TIP_UP = false;

/** 무대 안 모델의 세로 길이(월드 단위). 무대의 카메라와 바닥이 이 크기에 맞춰져 있습니다. */
export const SWORD_MODEL_HEIGHT = 1.7;

/** 받은 바이트의 비율(0~1)을 알려 주며 모델을 불러옵니다. */
export async function loadSwordModel(onProgress?: (ratio: number) => void): Promise<SwordMesh> {
  if (SWORD_MODEL_URL) {
    try {
      const mesh = await fetchModel(SWORD_MODEL_URL, onProgress);
      onProgress?.(1);
      return fitMesh(SWORD_MODEL_TIP_UP ? mesh : flipUpsideDown(mesh), SWORD_MODEL_HEIGHT);
    } catch (error) {
      console.warn('3D 모델 파일을 읽지 못해 기본 검을 보여 줍니다.', error);
    }
  }
  onProgress?.(1);
  return fitMesh(buildProceduralSword(), SWORD_MODEL_HEIGHT);
}

async function fetchModel(url: string, onProgress?: (ratio: number) => void): Promise<SwordMesh> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`모델 파일 응답 ${response.status}`);
  if (url.endsWith('.glb')) return parseGlb(await readWithProgress(response, onProgress));
  // .gltf: JSON 글자와, 그 안에 적힌 .bin 파일을 같은 폴더에서 받습니다.
  const text = await response.text();
  const base = new URL(url, window.location.href);
  const buffers = await Promise.all(
    gltfBufferUris(text).map(async (uri, index, all) => {
      const part = await fetch(new URL(uri, base));
      if (!part.ok) throw new Error(`모델 버퍼 응답 ${part.status}`);
      const bytes = await part.arrayBuffer();
      onProgress?.(Math.min((index + 1) / all.length, 0.99));
      return bytes;
    }),
  );
  return parseGltfText(text, buffers);
}

/** 위아래를 뒤집습니다(칼끝이 아래를 향하는 모델용). (x·y를 함께 뒤집는 것은 z축 180도 회전이라 감김 방향이 그대로입니다). */
function flipUpsideDown(mesh: SwordMesh): SwordMesh {
  const positions = mesh.positions.slice();
  const normals = mesh.normals.slice();
  for (let i = 0; i < positions.length; i += 3) {
    positions[i + 1] = -positions[i + 1]!;
    positions[i] = -positions[i]!;
    normals[i + 1] = -normals[i + 1]!;
    normals[i] = -normals[i]!;
  }
  return { ...mesh, positions, normals };
}

async function readWithProgress(response: Response, onProgress?: (ratio: number) => void): Promise<ArrayBuffer> {
  const total = Number(response.headers.get('content-length')) || 0;
  if (!response.body || !total || !onProgress) return response.arrayBuffer();
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let received = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.length;
    onProgress(Math.min(received / total, 0.99));
  }
  const out = new Uint8Array(received);
  let at = 0;
  for (const chunk of chunks) {
    out.set(chunk, at);
    at += chunk.length;
  }
  return out.buffer;
}
