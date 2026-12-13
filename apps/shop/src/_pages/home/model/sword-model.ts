// 계약 밖의 파일을 받을 때 쓰는 axios 인스턴스입니다.
import { http } from '@/shared/api';

// 모델을 세우고(alignSwordUp) 크기를 맞추는(fitMesh) 함수와 모델 타입입니다.
import { alignSwordUp, fitMesh, type SwordMesh } from '../lib/mesh';
// glTF 파일을 해석하는 함수들입니다.
import { glbTextureImages, gltfBufferUris, gltfTextureUris, parseGlb, parseGltfText } from '../lib/parse-gltf';
// 코드로 직접 만든 검입니다(모델 파일을 못 받았을 때의 대안).
import { buildProceduralSword } from '../lib/procedural-sword';

/**
 * 첫 화면 3D 무대의 기본 검 모델입니다.
 *
 * 지금은 "Excalibur - Fate/Grand Order"(Beto Alarcon, CC-BY-4.0, 출처는 README·바닥글·public/models/excalibur-fgo/LICENSE.txt)를 씁니다.
 * 그림(바탕색, 금속성·거칠기)은 1024px JPEG로 줄여 같은 폴더에 둡니다.
 * 다른 모델로 바꾸려면 코드를 고치지 않고 .glb 또는 .gltf(+.bin·그림)를 apps/shop/public/models/custom/에 넣습니다
 * (교체 폴더를 찾는 일은 custom-model.ts, 쓰는 법은 docs/3d-models.md). 교체 모델을 받지 못하거나 읽지 못하면 이 기본 모델로,
 * 기본 모델도 안 되면 코드로 직접 모델링한 검(lib/procedural-sword.ts)으로 돌아갑니다. 파일은 같은 사이트에서 받으므로 인터넷이 끊겨도 동작합니다.
 *
 * 모델의 방향은 파일마다 달라서, 칼 길이 방향을 찾아 칼끝이 위로 가게 무대가 직접 세웁니다(alignSwordUp).
 */
export const DEFAULT_SWORD_MODEL_URL = '/models/excalibur-fgo/excalibur-fgo.gltf';

/**
 * 무대 안 모델의 세로 길이(월드 단위)입니다. 무대의 카메라와 바닥이 이 크기에 맞춰져 있습니다.
 */
export const SWORD_MODEL_HEIGHT = 1.7;

/**
 * 모델을 불러옵니다. 받은 바이트의 비율(0~1)을 onProgress로 알려 줍니다.
 * customUrl은 서버가 교체 폴더에서 찾은 모델 주소(findCustomSwordModel)이고, 있으면 기본 모델보다 먼저 시도합니다.
 */
export async function loadSwordModel(onProgress?: (ratio: number) => void, customUrl?: string): Promise<SwordMesh> {
  // 교체 모델 → 기본 모델 순서로 받아 봅니다.
  for (const url of customUrl ? [customUrl, DEFAULT_SWORD_MODEL_URL] : [DEFAULT_SWORD_MODEL_URL]) {
    try {
      // 파일을 받아 해석합니다.
      const mesh = await fetchModel(url, onProgress);
      // 다 받았다고 알립니다. `?.()`는 함수가 있을 때만 부릅니다.
      onProgress?.(1);
      // 칼끝이 위로 가게 세우고 무대 크기에 맞춥니다.
      return fitMesh(alignSwordUp(mesh), SWORD_MODEL_HEIGHT);
    } catch (error) {
      // 실패하면 경고만 남기고 다음 후보(기본 모델, 마지막엔 코드로 만든 검)로 넘어갑니다. 인트로가 통째로 깨지는 것보다 낫습니다.
      console.warn(`3D 모델 파일(${url})을 읽지 못해 다른 모델을 보여 줍니다.`, error);
    }
  }
  // 기본 검도 "다 됐다"고 알리고 같은 크기로 맞춰 돌려줍니다.
  onProgress?.(1);
  return fitMesh(buildProceduralSword(), SWORD_MODEL_HEIGHT);
}

/**
 * 모델 파일은 API 계약 밖의 정적 파일이라 Zodios 대신 같은 axios 인스턴스(http)로 받습니다.
 * 실패 응답(4xx·5xx)은 axios가 오류로 던지므로, 받지 못하면 loadSwordModel이 기본 검으로 돌아갑니다.
 */
async function fetchModel(url: string, onProgress?: (ratio: number) => void): Promise<SwordMesh> {
  // .glb는 한 파일에 모두(그림까지) 들어 있는 바이너리 형식입니다. 주소의 ?·# 뒤는 빼고 대소문자 없이 확장자를 봅니다.
  if (/\.glb$/i.test(new URL(url, window.location.href).pathname)) {
    const bytes = await getBytes(url, onProgress);
    const mesh = parseGlb(bytes);
    // 파일 안의 그림을 꺼내 디코드합니다.
    const images = glbTextureImages(bytes);
    const [baseColor, metalRough] = await Promise.all([decodeImage(images.baseColor), decodeImage(images.metalRough)]);
    return withTextures(mesh, baseColor, metalRough);
  }
  // .gltf: JSON 글자와, 그 안에 적힌 .bin 파일을 같은 폴더에서 받습니다.
  const { data: text } = await http.get<unknown>(url, { responseType: 'text' });
  // 응답이 글자가 맞는지 확인합니다(외부 입력은 모양을 검사).
  if (typeof text !== 'string') throw new Error('모델 파일이 글자가 아닙니다.');
  // .bin·그림의 상대 주소를 절대 주소로 바꾸는 기준입니다.
  const base = new URL(url, window.location.href);
  // .bin 파일들을 동시에 받습니다. Promise.all은 여러 요청을 한꺼번에 보내고 모두 끝나길 기다립니다(하나씩 기다리는 것보다 빠름).
  const buffers = await Promise.all(
    gltfBufferUris(text).map(async (uri, index, all) => {
      const bytes = await getBytes(new URL(uri, base).href);
      // 받은 개수만큼 진행률을 알립니다. 마지막 1은 다 끝난 뒤에 알리려고 0.99에서 멈춥니다.
      onProgress?.(Math.min((index + 1) / all.length, 0.99));
      return bytes;
    }),
  );
  // 글자와 바이너리로 삼각형 모델을 만듭니다.
  const mesh = parseGltfText(text, buffers);
  // 그림(바탕색, 금속성·거칠기) 파일 이름을 찾습니다.
  const uris = gltfTextureUris(text);
  // 그림 두 장도 동시에 받습니다. 없는 그림은 undefined로 둡니다.
  const [baseColor, metalRough] = await Promise.all([
    uris.baseColor ? loadImage(new URL(uris.baseColor, base)) : undefined,
    uris.metalRough ? loadImage(new URL(uris.metalRough, base)) : undefined,
  ]);
  return withTextures(mesh, baseColor, metalRough);
}

/**
 * 받은 그림만 골라 모델에 붙입니다. 텍스처 좌표가 없거나 그림을 하나도 못 받았으면 그림 없이(재질 색으로) 돌려줍니다.
 */
function withTextures(mesh: SwordMesh, baseColor?: ImageBitmap, metalRough?: ImageBitmap): SwordMesh {
  if (!mesh.uvs || (!baseColor && !metalRough)) return mesh;
  return { ...mesh, textures: { ...(baseColor ? { baseColor } : {}), ...(metalRough ? { metalRough } : {}) } };
}

/**
 * .glb에서 꺼낸 그림을 디코드합니다. 없거나 디코드할 수 없으면 그림 없이 그립니다.
 */
async function decodeImage(blob: Blob | undefined): Promise<ImageBitmap | undefined> {
  // 그림 디코드 기능이 없는 환경이면 건너뜁니다.
  if (!blob || typeof createImageBitmap !== 'function') return undefined;
  try {
    return await createImageBitmap(blob);
  } catch {
    return undefined;
  }
}

/**
 * 그림 파일을 받아 디코드합니다. 못 받거나 디코드할 수 없으면 그림 없이(재질 색으로) 그립니다.
 */
async function loadImage(url: URL): Promise<ImageBitmap | undefined> {
  try {
    // 그림 디코드 기능이 없는 환경(테스트의 jsdom 등)이면 건너뜁니다.
    if (typeof createImageBitmap !== 'function') return undefined;
    const { data } = await http.get<unknown>(url.href, { responseType: 'blob' });
    if (!(data instanceof Blob)) return undefined;
    return await createImageBitmap(data);
  } catch {
    return undefined;
  }
}

/**
 * 바이너리 파일을 받습니다. 전체 크기(content-length)를 알면 받은 비율을 알려 줍니다.
 */
async function getBytes(url: string, onProgress?: (ratio: number) => void): Promise<ArrayBuffer> {
  const { data } = await http.get<unknown>(url, {
    // 응답을 ArrayBuffer(날것의 바이트)로 받습니다.
    responseType: 'arraybuffer',
    // 진행률 콜백이 있을 때만 내려받기 진행을 듣습니다.
    onDownloadProgress: onProgress
      ? ({ loaded, total }) => {
          if (total) onProgress(Math.min(loaded / total, 0.99));
        }
      : undefined,
  });
  // 응답이 바이너리가 맞는지 확인합니다.
  if (!(data instanceof ArrayBuffer)) throw new Error('모델 파일이 바이너리가 아닙니다.');
  return data;
}
