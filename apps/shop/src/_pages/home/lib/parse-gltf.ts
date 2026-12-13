// 삼각형을 모으는 도구와 메시·재질·벡터 타입입니다.
import { MeshBuilder, type MeshMaterial, type SwordMesh, type Uv, type Vec3 } from './mesh';

/**
 * glTF 2.0(.glb 바이너리, 또는 .gltf+외부 .bin)에서 메시를 읽습니다. 3D 무대에 필요한 만큼만 읽는 작은 읽개입니다.
 * (three.js 같은 큰 라이브러리를 쓰지 않아 번들이 가볍습니다.)
 * - 장면의 노드 변환(matrix 또는 위치·회전·크기)을 적용한 모든 삼각형 프리미티브(POSITION, 있으면 NORMAL, 인덱스)
 * - 재질: pbrMetallicRoughness와 KHR_materials_pbrSpecularGlossiness(반사색·광택). 반투명(BLEND) 재질의 메시는 그리지 않습니다.
 * - 텍스처 좌표(TEXCOORD_0)는 읽고, 그림은 .gltf면 gltfTextureUris가 파일 이름을, .glb면 glbTextureImages가 파일 안의 그림을 꺼내 줍니다(받아서 붙이는 일은 model/sword-model.ts).
 *   법선 맵·애니메이션·스킨은 읽지 않습니다. 크기와 위치는 무대가 맞춥니다.
 *
 * 이 함수는 .glb(한 파일에 JSON과 바이너리가 함께 든 형식)를 읽습니다.
 */
export function parseGlb(buffer: ArrayBuffer): SwordMesh {
  const { json, bin } = readGlb(buffer);
  return parseGltf(json, [bin]);
}

/**
 * .glb 안에 함께 든 바탕색·금속성/거칠기 그림을 Blob으로 꺼냅니다(.gltf처럼 따로 받을 파일이 없기 때문입니다).
 * 그림이 파일 밖(uri)에 있거나 없으면 그 칸은 비웁니다.
 */
export function glbTextureImages(buffer: ArrayBuffer): { baseColor?: Blob; metalRough?: Blob } {
  const { json, bin } = readGlb(buffer);
  const { baseColor, metalRough } = pbrImages(json);
  // 그림이 가리키는 bufferView 구간을 BIN 조각에서 잘라 Blob으로 만듭니다. 형식(mimeType)은 디코드할 때 씁니다.
  const blobOf = (image: GltfImage | undefined) => {
    const view = image?.bufferView === undefined ? undefined : json.bufferViews?.[image.bufferView];
    if (!view) return undefined;
    const start = view.byteOffset ?? 0;
    return new Blob([bin.slice(start, start + view.byteLength)], { type: image?.mimeType ?? '' });
  };
  const baseColorBlob = blobOf(baseColor);
  const metalRoughBlob = blobOf(metalRough);
  return {
    ...(baseColorBlob ? { baseColor: baseColorBlob } : {}),
    ...(metalRoughBlob ? { metalRough: metalRoughBlob } : {}),
  };
}

/**
 * .glb를 조각으로 나눠 JSON과 BIN을 돌려줍니다.
 */
function readGlb(buffer: ArrayBuffer): { json: GltfJson; bin: ArrayBuffer } {
  // DataView: 바이트 덩어리에서 원하는 위치의 숫자를 읽는 도구입니다.
  const view = new DataView(buffer);
  // 파일 맨 앞 4바이트가 'glTF' 표식(0x46546c67)인지 확인합니다. true는 리틀 엔디언으로 읽으라는 뜻입니다.
  if (buffer.byteLength < 20 || view.getUint32(0, true) !== 0x46546c67) throw new Error('GLB 파일이 아닙니다.');
  // 머리 12바이트 뒤부터 조각(chunk)이 이어집니다.
  let offset = 12;
  let json: GltfJson | undefined;
  let bin: ArrayBuffer | undefined;
  // 조각을 차례로 읽습니다. 조각마다 [길이 4바이트][종류 4바이트][내용]입니다.
  while (offset + 8 <= buffer.byteLength) {
    const length = view.getUint32(offset, true);
    const type = view.getUint32(offset + 4, true);
    const start = offset + 8;
    // 종류가 'JSON'이면 글자로 풀어 해석하고,
    if (type === 0x4e4f534a) json = parseJson(new TextDecoder().decode(new Uint8Array(buffer, start, length)));
    // 'BIN'이면 그 부분의 바이트를 잘라 둡니다.
    else if (type === 0x004e4942) bin = buffer.slice(start, start + length);
    // 다음 조각으로 넘어갑니다.
    offset = start + length;
  }
  // 둘 중 하나라도 없으면 읽을 수 없습니다.
  if (!json || !bin) throw new Error('GLB 파일에 JSON 또는 BIN 조각이 없습니다.');
  return { json, bin };
}

/**
 * .gltf의 JSON 글자와, 그 buffers 순서대로 받아 둔 바이트로 메시를 만듭니다.
 */
export function parseGltfText(text: string, buffers: ArrayBuffer[]): SwordMesh {
  return parseGltf(parseJson(text), buffers);
}

/**
 * .gltf의 buffers[].uri 목록(.gltf 파일 기준 상대 경로)입니다. 이 목록의 파일을 받아 parseGltfText에 넘깁니다.
 */
export function gltfBufferUris(text: string): string[] {
  return (parseJson(text).buffers ?? []).map((buffer) => buffer.uri ?? '');
}

/**
 * 바탕색·금속성/거칠기 그림의 uri(.gltf 파일 기준 상대 경로)를 알려 줍니다. 없으면 빈 객체입니다.
 */
export function gltfTextureUris(text: string): { baseColor?: string; metalRough?: string } {
  const images = pbrImages(parseJson(text));
  const baseColor = images.baseColor?.uri;
  const metalRough = images.metalRough?.uri;
  // 찾은 것만 넣어 돌려줍니다.
  return { ...(baseColor ? { baseColor } : {}), ...(metalRough ? { metalRough } : {}) };
}

/**
 * PBR 설정이 있는 첫 재질의 바탕색·금속성/거칠기 그림 항목입니다(.gltf는 uri, .glb는 bufferView로 가리킵니다).
 */
function pbrImages(json: GltfJson): { baseColor?: GltfImage; metalRough?: GltfImage } {
  // 재질 가운데 PBR 설정이 있는 첫 재질을 봅니다.
  const pbr = json.materials?.find((material) => material.pbrMetallicRoughness)?.pbrMetallicRoughness;
  // 텍스처 번호 → 그림 번호 → 그림 항목 순서로 따라갑니다. 중간에 없으면 undefined입니다.
  const imageOf = (texture: { index?: number } | undefined) => {
    const source = texture?.index === undefined ? undefined : json.textures?.[texture.index]?.source;
    return source === undefined ? undefined : json.images?.[source];
  };
  return { baseColor: imageOf(pbr?.baseColorTexture), metalRough: imageOf(pbr?.metallicRoughnessTexture) };
}

// 그림 항목입니다. 파일 밖 그림은 uri, .glb 안 그림은 bufferView와 형식(mimeType)을 가집니다.
interface GltfImage {
  uri?: string;
  bufferView?: number;
  mimeType?: string;
}

// 4×4 행렬을 숫자 16개 배열로 다룹니다.
type Matrix = number[]; // 열 우선 4×4

// 장면을 이루는 노드입니다. 자식 노드, 그릴 메시, 그리고 위치·회전·크기(또는 행렬)를 가집니다.
interface GltfNode {
  children?: number[];
  mesh?: number;
  matrix?: number[];
  translation?: number[];
  rotation?: number[];
  scale?: number[];
}

// 재질입니다. 읽는 필드만 적었습니다.
interface GltfMaterial {
  alphaMode?: string;
  pbrMetallicRoughness?: {
    baseColorFactor?: number[];
    metallicFactor?: number;
    roughnessFactor?: number;
    baseColorTexture?: { index?: number };
    metallicRoughnessTexture?: { index?: number };
  };
  extensions?: {
    KHR_materials_pbrSpecularGlossiness?: { specularFactor?: number[]; glossinessFactor?: number };
  };
}

// glTF JSON에서 우리가 읽는 부분만 적은 타입입니다. 모두 "없을 수 있음"(?)으로 두어 읽을 때마다 확인하게 합니다.
interface GltfJson {
  scene?: number;
  scenes?: Array<{ nodes?: number[] }>;
  nodes?: GltfNode[];
  buffers?: Array<{ uri?: string }>;
  textures?: Array<{ source?: number }>;
  images?: GltfImage[];
  meshes?: Array<{
    primitives?: Array<{
      attributes?: { POSITION?: number; NORMAL?: number; TEXCOORD_0?: number };
      indices?: number;
      material?: number;
      mode?: number;
    }>;
  }>;
  accessors?: Array<{ bufferView?: number; byteOffset?: number; componentType: number; count: number; type: string }>;
  bufferViews?: Array<{ buffer?: number; byteOffset?: number; byteLength: number; byteStride?: number }>;
  materials?: GltfMaterial[];
}

/**
 * JSON 글자를 해석하고 모양을 대강 확인합니다. 필요한 필드만 쓰고, 없는 값은 읽을 때 다시 확인합니다.
 */
function parseJson(text: string): GltfJson {
  // JSON.parse 결과는 무엇이든 될 수 있어 unknown으로 받습니다.
  const value: unknown = JSON.parse(text);
  // 객체가 아니면 glTF가 아닙니다.
  if (typeof value !== 'object' || value === null) throw new Error('glTF의 JSON이 올바르지 않습니다.');
  return value;
}

// 단위 행렬(아무 변환도 하지 않는 행렬)입니다.
const IDENTITY: Matrix = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

/**
 * 행렬 두 개를 곱합니다(변환을 이어 붙임). 부모의 변환에 자식의 변환을 더할 때 씁니다.
 */
function multiply(a: Matrix, b: Matrix): Matrix {
  const out = new Array<number>(16).fill(0);
  for (let col = 0; col < 4; col++)
    for (let row = 0; row < 4; row++)
      for (let k = 0; k < 4; k++) out[col * 4 + row]! += a[k * 4 + row]! * b[col * 4 + k]!;
  return out;
}

/**
 * 노드의 위치·회전·크기를 4×4 행렬로 만듭니다.
 */
function localMatrix(node: GltfNode): Matrix {
  // 행렬이 직접 적혀 있으면 그대로 씁니다.
  if (node.matrix?.length === 16) return node.matrix;
  // 위치(없으면 0), 회전(사원수, 없으면 회전 없음), 크기(없으면 1)를 꺼냅니다. 구조 분해의 `= 0`은 값이 없을 때의 기본값입니다.
  const [tx = 0, ty = 0, tz = 0] = node.translation ?? [];
  const [qx = 0, qy = 0, qz = 0, qw = 1] = node.rotation ?? [];
  const [sx = 1, sy = 1, sz = 1] = node.scale ?? [];
  // 사원수를 회전 행렬로 바꾸는 공식에 쓰이는 곱들입니다.
  const [xx, yy, zz] = [qx * qx, qy * qy, qz * qz];
  const [xy, xz, yz] = [qx * qy, qx * qz, qy * qz];
  const [wx, wy, wz] = [qw * qx, qw * qy, qw * qz];
  // 회전에 크기를 곱하고 마지막 열에 위치를 넣은 행렬입니다.
  return [
    (1 - 2 * (yy + zz)) * sx,
    2 * (xy + wz) * sx,
    2 * (xz - wy) * sx,
    0,
    2 * (xy - wz) * sy,
    (1 - 2 * (xx + zz)) * sy,
    2 * (yz + wx) * sy,
    0,
    2 * (xz + wy) * sz,
    2 * (yz - wx) * sz,
    (1 - 2 * (xx + yy)) * sz,
    0,
    tx,
    ty,
    tz,
    1,
  ];
}

/**
 * 점을 행렬로 옮깁니다(회전·크기·이동 모두 적용).
 */
const transformPoint = (m: Matrix, p: Vec3): Vec3 => [
  m[0]! * p[0] + m[4]! * p[1] + m[8]! * p[2] + m[12]!,
  m[1]! * p[0] + m[5]! * p[1] + m[9]! * p[2] + m[13]!,
  m[2]! * p[0] + m[6]! * p[1] + m[10]! * p[2] + m[14]!,
];

/**
 * 방향(법선)을 행렬로 돌립니다. 이동은 적용하지 않고, 길이를 1로 다시 맞춥니다.
 */
function transformDirection(m: Matrix, d: Vec3): Vec3 {
  const x = m[0]! * d[0] + m[4]! * d[1] + m[8]! * d[2];
  const y = m[1]! * d[0] + m[5]! * d[1] + m[9]! * d[2];
  const z = m[2]! * d[0] + m[6]! * d[1] + m[10]! * d[2];
  const length = Math.hypot(x, y, z) || 1;
  return [x / length, y / length, z / length];
}

/**
 * 해석한 JSON과 바이트로 메시를 만듭니다. 장면의 노드를 뿌리부터 따라가며 메시를 그립니다.
 */
function parseGltf(gltf: GltfJson, buffers: ArrayBuffer[]): SwordMesh {
  // 삼각형을 모을 도구입니다.
  const builder = new MeshBuilder();
  const nodes = gltf.nodes ?? [];
  // 시작할 뿌리 노드들입니다. 장면 정보가 없으면 모든 노드를 뿌리로 봅니다.
  const roots = gltf.scenes?.[gltf.scene ?? 0]?.nodes ?? nodes.map((_, index) => index);

  // 노드 하나를 방문합니다. 부모의 변환을 물려받아 자기 변환을 곱하고, 메시가 있으면 그리고, 자식들을 방문합니다(재귀).
  const visit = (index: number, parent: Matrix, depth: number) => {
    const node = nodes[index];
    // 없는 노드이거나 너무 깊으면(32단계, 잘못된 파일의 무한 반복 방지) 그만둡니다.
    if (!node || depth > 32) return;
    const world = multiply(parent, localMatrix(node));
    if (node.mesh !== undefined) drawMesh(gltf, buffers, builder, node.mesh, world);
    for (const child of node.children ?? []) visit(child, world, depth + 1);
  };
  for (const root of roots) visit(root, IDENTITY, 0);
  // 노드가 없는 파일은 메시를 그대로 그립니다.
  if (nodes.length === 0) (gltf.meshes ?? []).forEach((_, index) => drawMesh(gltf, buffers, builder, index, IDENTITY));

  const result = builder.build();
  // 그릴 삼각형이 하나도 없으면 오류로 알립니다(기본 검으로 돌아가게 됨).
  if (result.positions.length === 0) throw new Error('glTF 파일에 그릴 삼각형이 없습니다.');
  return result;
}

/**
 * 메시 하나를 그립니다. 메시는 프리미티브(같은 재질의 삼각형 묶음) 여러 개로 이뤄집니다.
 */
function drawMesh(gltf: GltfJson, buffers: ArrayBuffer[], builder: MeshBuilder, meshIndex: number, world: Matrix) {
  for (const primitive of gltf.meshes?.[meshIndex]?.primitives ?? []) {
    // 삼각형(mode 4)만 그립니다. 선·점은 건너뜁니다.
    if ((primitive.mode ?? 4) !== 4) continue;
    // 위치가 없으면 그릴 수 없습니다.
    const positionIndex = primitive.attributes?.POSITION;
    if (positionIndex === undefined) continue;
    const material = gltf.materials?.[primitive.material ?? -1];
    // 반투명 재질은 건너뜁니다.
    if (material?.alphaMode === 'BLEND') continue;
    // 위치·법선·텍스처 좌표를 숫자 배열로 읽습니다.
    const positions = readAccessor(gltf, buffers, positionIndex);
    const normalIndex = primitive.attributes?.NORMAL;
    const normals = normalIndex === undefined ? undefined : readAccessor(gltf, buffers, normalIndex);
    const uvIndex = primitive.attributes?.TEXCOORD_0;
    const uvs = uvIndex === undefined ? undefined : readAccessor(gltf, buffers, uvIndex);
    // 인덱스(꼭짓점을 가리키는 번호)가 없으면 0, 1, 2, … 순서대로 씁니다.
    const indices =
      primitive.indices === undefined
        ? Array.from({ length: positions.length / 3 }, (_, i) => i)
        : Array.from(readAccessor(gltf, buffers, primitive.indices));
    // 재질을 무대가 쓰는 모양으로 바꿉니다.
    const surface = materialOf(material);
    // i번째 꼭짓점의 위치·법선·텍스처 좌표를 꺼내는 작은 함수들입니다. 위치와 법선은 노드의 변환을 적용합니다.
    const point = (i: number): Vec3 =>
      transformPoint(world, [positions[i * 3]!, positions[i * 3 + 1]!, positions[i * 3 + 2]!]);
    const normal = (n: Float32Array, i: number): Vec3 =>
      transformDirection(world, [n[i * 3]!, n[i * 3 + 1]!, n[i * 3 + 2]!]);
    const uv = (t: Float32Array, i: number): Uv => [t[i * 2]!, t[i * 2 + 1]!];
    // 인덱스를 세 개씩 묶어 삼각형으로 더합니다.
    for (let i = 0; i + 2 < indices.length; i += 3) {
      const [a, b, c] = [indices[i]!, indices[i + 1]!, indices[i + 2]!];
      builder.triangle(
        point(a),
        point(b),
        point(c),
        surface,
        normals ? [normal(normals, a), normal(normals, b), normal(normals, c)] : undefined,
        uvs ? [uv(uvs, a), uv(uvs, b), uv(uvs, c)] : undefined,
      );
    }
  }
}

// 자료 종류마다 숫자가 몇 개씩 묶이는지입니다(VEC3는 x·y·z 3개).
const COMPONENTS: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };

/**
 * 접근자(accessor)가 가리키는 숫자들을 Float32Array로 읽습니다. glTF는 "버퍼 → 뷰 → 접근자" 3단계로 자료를 가리킵니다.
 */
function readAccessor(gltf: GltfJson, buffers: ArrayBuffer[], index: number): Float32Array {
  const accessor = gltf.accessors?.[index];
  // 없는 접근자면 오류입니다.
  if (!accessor) throw new Error(`glTF 접근자 ${index}가 없습니다.`);
  // 접근자가 가리키는 뷰와, 뷰가 가리키는 바이트 덩어리를 찾습니다.
  const view = accessor.bufferView === undefined ? undefined : gltf.bufferViews?.[accessor.bufferView];
  const source = buffers[view?.buffer ?? 0];
  if (!view || !source) throw new Error(`glTF 접근자 ${index}의 버퍼가 없습니다.`);
  const bin = new DataView(source);
  // 한 묶음의 숫자 개수입니다.
  const size = COMPONENTS[accessor.type] ?? 1;
  // 숫자 하나의 바이트 수입니다. 5126은 32비트 실수, 5123은 16비트 양의 정수 같은 glTF의 자료형 번호입니다.
  const bytes = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }[accessor.componentType];
  if (!bytes) throw new Error(`glTF 접근자 ${index}의 자료형을 읽을 수 없습니다.`);
  // 한 묶음에서 다음 묶음까지의 간격입니다. 적혀 있지 않으면 딱 붙어 있습니다.
  const stride = view.byteStride ?? size * bytes;
  // 읽기 시작할 위치입니다.
  const base = (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0);
  const out = new Float32Array(accessor.count * size);
  // 묶음마다, 숫자마다 자료형에 맞는 방법으로 읽습니다.
  for (let i = 0; i < accessor.count; i++) {
    for (let k = 0; k < size; k++) {
      const at = base + i * stride + k * bytes;
      out[i * size + k] =
        accessor.componentType === 5126
          ? bin.getFloat32(at, true)
          : accessor.componentType === 5125
            ? bin.getUint32(at, true)
            : accessor.componentType === 5123
              ? bin.getUint16(at, true)
              : accessor.componentType === 5122
                ? bin.getInt16(at, true)
                : accessor.componentType === 5121
                  ? bin.getUint8(at)
                  : bin.getInt8(at);
    }
  }
  return out;
}

/**
 * 재질 하나를 무대의 [바탕색, 금속성, 거칠기]로 바꿉니다.
 * 반사색·광택 방식(옛 확장)은 반사색을 바탕색, 금속 1, 거칠기 1-광택으로 읽습니다.
 */
function materialOf(material: GltfMaterial | undefined): MeshMaterial {
  const specGloss = material?.extensions?.KHR_materials_pbrSpecularGlossiness;
  if (specGloss) {
    // 색이 적혀 있지 않으면 밝은 회색(0.8)입니다.
    const [r = 0.8, g = 0.8, b = 0.8] = specGloss.specularFactor ?? [];
    return { color: [r, g, b], metal: 1, rough: 1 - (specGloss.glossinessFactor ?? 0.5) };
  }
  const pbr = material?.pbrMetallicRoughness;
  const [r = 0.8, g = 0.8, b = 0.8] = pbr?.baseColorFactor ?? [];
  // 금속성·거칠기 그림이 있으면 숫자 대신 그림 값을 쓰도록 거칠기 기본값을 1로 둡니다.
  const textured = pbr?.metallicRoughnessTexture !== undefined;
  return { color: [r, g, b], metal: pbr?.metallicFactor ?? 1, rough: pbr?.roughnessFactor ?? (textured ? 1 : 0.4) };
}
