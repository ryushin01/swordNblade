// 서버(빌드·개발 서버)에서만 부르는 파일입니다. 폴더를 읽어야 해서 node:fs를 씁니다.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

/**
 * 3D 모델 교체 폴더입니다(apps/shop/public 기준). 여기에 .glb 또는 .gltf(+.bin·그림)를 넣으면 목록에 등록하지 않아도
 * 첫 화면 인트로의 검이 그 모델로 바뀝니다. 쓰는 법은 docs/3d-models.md에 있습니다.
 */
export const CUSTOM_MODEL_DIR = 'models/custom';

// 읽을 수 있는 모델 파일 확장자입니다(대소문자 무시).
const MODEL_FILE = /\.(glb|gltf)$/i;
// 숨김 파일(.DS_Store 등)과 macOS 압축 찌꺼기(__MACOSX)는 건너뜁니다.
const skip = (name: string) => name.startsWith('.') || name.startsWith('_');

/**
 * 교체 폴더에서 모델 파일을 찾아 사이트 주소(/models/custom/…)로 돌려줍니다. 없으면 undefined입니다.
 * 폴더 바로 아래와 한 단계 아래 폴더(압축을 푼 폴더째 넣은 경우)까지 보고, 여러 개면 경로 이름순 첫 파일을 씁니다.
 * 첫 화면은 요청마다(개발 서버·서버 모드) 또는 빌드할 때(정적 내보내기) 이 함수를 부르므로, 파일을 넣기만 하면 반영됩니다.
 */
export function findCustomSwordModel(publicDir = join(process.cwd(), 'public')): string | undefined {
  const root = join(publicDir, CUSTOM_MODEL_DIR);
  // 폴더 안의 항목 이름을 [경로 조각…] 목록으로 모읍니다.
  const found: string[][] = [];
  for (const entry of list(root)) {
    if (entry.isFile() && MODEL_FILE.test(entry.name)) found.push([entry.name]);
    // 한 단계 아래 폴더의 파일까지만 봅니다(textures/ 같은 더 깊은 폴더는 모델이 아님).
    if (entry.isDirectory()) {
      for (const child of list(join(root, entry.name))) {
        if (child.isFile() && MODEL_FILE.test(child.name)) found.push([entry.name, child.name]);
      }
    }
  }
  // 경로 이름순으로 정렬해 늘 같은 파일을 고릅니다.
  const first = found.map((parts) => parts.join('/')).sort()[0];
  if (!first) return undefined;
  // 파일 이름의 빈칸·한글 등이 주소에서 깨지지 않게 조각마다 인코딩합니다.
  return `/${CUSTOM_MODEL_DIR}/${first.split('/').map(encodeURIComponent).join('/')}`;
}

/**
 * 폴더 항목을 읽습니다. 폴더가 없으면(아직 모델을 넣지 않음) 빈 목록입니다.
 */
function list(dir: string) {
  try {
    return readdirSync(dir, { withFileTypes: true }).filter((entry) => !skip(entry.name));
  } catch {
    return [];
  }
}
