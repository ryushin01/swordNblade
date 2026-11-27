import { http } from '@/shared/api';

import { alignSwordUp, fitMesh, type SwordMesh } from '../lib/mesh';
import { gltfBufferUris, gltfTextureUris, parseGlb, parseGltfText } from '../lib/parse-gltf';
import { buildProceduralSword } from '../lib/procedural-sword';

/**
 * 첫 화면 3D 무대에 올릴 검 모델을 정하는 유일한 곳입니다.
 *
 * 지금은 "Excalibur - Fate/Grand Order"(Beto Alarcon, CC-BY-4.0, 출처는 README·바닥글·public/models/excalibur-fgo/LICENSE.txt)를 씁니다.
 * 그림(바탕색, 금속성·거칠기)은 1024px JPEG로 줄여 같은 폴더에 둡니다.
 * 다른 모델로 바꾸려면 .glb 또는 .gltf(+.bin)를 apps/shop/public/models/ 아래에 두고 아래 SWORD_MODEL_URL만 바꿉니다
 * (바꾼 모델의 저작자 표기도 함께). 파일은 같은 사이트에서 받으므로 인터넷이 끊겨도 동작하고, 받지 못하거나
 * 읽지 못하면 코드로 직접 모델링한 검(lib/procedural-sword.ts)으로 돌아갑니다. 읽는 범위는 lib/parse-gltf.ts에 있습니다.
 *
 * 모델의 방향은 파일마다 달라서, 칼 길이 방향을 찾아 칼끝이 위로 가게 무대가 직접 세웁니다(alignSwordUp).
 */
export const SWORD_MODEL_URL: string | null = '/models/excalibur-fgo/excalibur-fgo.gltf';

/** 무대 안 모델의 세로 길이(월드 단위). 무대의 카메라와 바닥이 이 크기에 맞춰져 있습니다. */
export const SWORD_MODEL_HEIGHT = 1.7;

/** 받은 바이트의 비율(0~1)을 알려 주며 모델을 불러옵니다. */
export async function loadSwordModel(onProgress?: (ratio: number) => void): Promise<SwordMesh> {
  if (SWORD_MODEL_URL) {
    try {
      const mesh = await fetchModel(SWORD_MODEL_URL, onProgress);
      onProgress?.(1);
      return fitMesh(alignSwordUp(mesh), SWORD_MODEL_HEIGHT);
    } catch (error) {
      console.warn('3D 모델 파일을 읽지 못해 기본 검을 보여 줍니다.', error);
    }
  }
  onProgress?.(1);
  return fitMesh(buildProceduralSword(), SWORD_MODEL_HEIGHT);
}

/**
 * 모델 파일은 API 계약 밖의 정적 파일이라 Zodios 대신 같은 axios 인스턴스(http)로 받습니다.
 * 실패 응답(4xx·5xx)은 axios가 오류로 던지므로, 받지 못하면 loadSwordModel이 기본 검으로 돌아갑니다.
 */
async function fetchModel(url: string, onProgress?: (ratio: number) => void): Promise<SwordMesh> {
  if (url.endsWith('.glb')) return parseGlb(await getBytes(url, onProgress));
  // .gltf: JSON 글자와, 그 안에 적힌 .bin 파일을 같은 폴더에서 받습니다.
  const { data: text } = await http.get<unknown>(url, { responseType: 'text' });
  if (typeof text !== 'string') throw new Error('모델 파일이 글자가 아닙니다.');
  const base = new URL(url, window.location.href);
  const buffers = await Promise.all(
    gltfBufferUris(text).map(async (uri, index, all) => {
      const bytes = await getBytes(new URL(uri, base).href);
      onProgress?.(Math.min((index + 1) / all.length, 0.99));
      return bytes;
    }),
  );
  const mesh = parseGltfText(text, buffers);
  const uris = gltfTextureUris(text);
  const [baseColor, metalRough] = await Promise.all([
    uris.baseColor ? loadImage(new URL(uris.baseColor, base)) : undefined,
    uris.metalRough ? loadImage(new URL(uris.metalRough, base)) : undefined,
  ]);
  if (!mesh.uvs || (!baseColor && !metalRough)) return mesh;
  return { ...mesh, textures: { ...(baseColor ? { baseColor } : {}), ...(metalRough ? { metalRough } : {}) } };
}

/** 그림 파일을 받아 디코드합니다. 못 받거나 디코드할 수 없으면 그림 없이(재질 색으로) 그립니다. */
async function loadImage(url: URL): Promise<ImageBitmap | undefined> {
  try {
    if (typeof createImageBitmap !== 'function') return undefined;
    const { data } = await http.get<unknown>(url.href, { responseType: 'blob' });
    if (!(data instanceof Blob)) return undefined;
    return await createImageBitmap(data);
  } catch {
    return undefined;
  }
}

/** 바이너리 파일을 받습니다. 전체 크기(content-length)를 알면 받은 비율을 알려 줍니다. */
async function getBytes(url: string, onProgress?: (ratio: number) => void): Promise<ArrayBuffer> {
  const { data } = await http.get<unknown>(url, {
    responseType: 'arraybuffer',
    onDownloadProgress: onProgress
      ? ({ loaded, total }) => {
          if (total) onProgress(Math.min(loaded / total, 0.99));
        }
      : undefined,
  });
  if (!(data instanceof ArrayBuffer)) throw new Error('모델 파일이 바이너리가 아닙니다.');
  return data;
}
