import { MeshBuilder, type MeshMaterial, type SwordMesh, type Uv, type Vec3 } from './mesh';

/**
 * glTF 2.0(.glb 바이너리, 또는 .gltf+외부 .bin)에서 메시를 읽습니다. 3D 무대에 필요한 만큼만 읽는 작은 읽개입니다.
 * - 장면의 노드 변환(matrix 또는 위치·회전·크기)을 적용한 모든 삼각형 프리미티브(POSITION, 있으면 NORMAL, 인덱스)
 * - 재질: pbrMetallicRoughness와 KHR_materials_pbrSpecularGlossiness(반사색·광택). 반투명(BLEND) 재질의 메시는 그리지 않습니다.
 * - 텍스처 좌표(TEXCOORD_0)는 읽고, 그림 파일은 gltfTextureUris로 알려 줍니다(받아서 붙이는 일은 model/sword-model.ts). 법선 맵·애니메이션·스킨은 읽지 않습니다. 크기와 위치는 무대가 맞춥니다.
 */
export function parseGlb(buffer: ArrayBuffer): SwordMesh {
  const view = new DataView(buffer);
  if (buffer.byteLength < 20 || view.getUint32(0, true) !== 0x46546c67) throw new Error('GLB 파일이 아닙니다.');
  let offset = 12;
  let json: GltfJson | undefined;
  let bin: ArrayBuffer | undefined;
  while (offset + 8 <= buffer.byteLength) {
    const length = view.getUint32(offset, true);
    const type = view.getUint32(offset + 4, true);
    const start = offset + 8;
    if (type === 0x4e4f534a) json = parseJson(new TextDecoder().decode(new Uint8Array(buffer, start, length)));
    else if (type === 0x004e4942) bin = buffer.slice(start, start + length);
    offset = start + length;
  }
  if (!json || !bin) throw new Error('GLB 파일에 JSON 또는 BIN 조각이 없습니다.');
  return parseGltf(json, [bin]);
}

/** .gltf의 JSON 글자와, 그 buffers 순서대로 받아 둔 바이트로 메시를 만듭니다. */
export function parseGltfText(text: string, buffers: ArrayBuffer[]): SwordMesh {
  return parseGltf(parseJson(text), buffers);
}

/** .gltf의 buffers[].uri 목록(.gltf 파일 기준 상대 경로) */
export function gltfBufferUris(text: string): string[] {
  return (parseJson(text).buffers ?? []).map((buffer) => buffer.uri ?? '');
}

/** 바탕색·금속성/거칠기 그림의 uri(.gltf 파일 기준 상대 경로). 없으면 빈 값 */
export function gltfTextureUris(text: string): { baseColor?: string; metalRough?: string } {
  const json = parseJson(text);
  const pbr = json.materials?.find((material) => material.pbrMetallicRoughness)?.pbrMetallicRoughness;
  const uriOf = (texture: { index?: number } | undefined) => {
    const source = texture?.index === undefined ? undefined : json.textures?.[texture.index]?.source;
    return source === undefined ? undefined : json.images?.[source]?.uri;
  };
  const baseColor = uriOf(pbr?.baseColorTexture);
  const metalRough = uriOf(pbr?.metallicRoughnessTexture);
  return { ...(baseColor ? { baseColor } : {}), ...(metalRough ? { metalRough } : {}) };
}

type Matrix = number[]; // 열 우선 4×4

interface GltfNode {
  children?: number[];
  mesh?: number;
  matrix?: number[];
  translation?: number[];
  rotation?: number[];
  scale?: number[];
}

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

interface GltfJson {
  scene?: number;
  scenes?: Array<{ nodes?: number[] }>;
  nodes?: GltfNode[];
  buffers?: Array<{ uri?: string }>;
  textures?: Array<{ source?: number }>;
  images?: Array<{ uri?: string }>;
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

/** 모양을 대강 확인한 JSON. 필요한 필드만 쓰고, 없는 값은 읽을 때 다시 확인합니다. */
function parseJson(text: string): GltfJson {
  const value: unknown = JSON.parse(text);
  if (typeof value !== 'object' || value === null) throw new Error('glTF의 JSON이 올바르지 않습니다.');
  return value;
}

const IDENTITY: Matrix = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

function multiply(a: Matrix, b: Matrix): Matrix {
  const out = new Array<number>(16).fill(0);
  for (let col = 0; col < 4; col++)
    for (let row = 0; row < 4; row++)
      for (let k = 0; k < 4; k++) out[col * 4 + row]! += a[k * 4 + row]! * b[col * 4 + k]!;
  return out;
}

function localMatrix(node: GltfNode): Matrix {
  if (node.matrix?.length === 16) return node.matrix;
  const [tx = 0, ty = 0, tz = 0] = node.translation ?? [];
  const [qx = 0, qy = 0, qz = 0, qw = 1] = node.rotation ?? [];
  const [sx = 1, sy = 1, sz = 1] = node.scale ?? [];
  const [xx, yy, zz] = [qx * qx, qy * qy, qz * qz];
  const [xy, xz, yz] = [qx * qy, qx * qz, qy * qz];
  const [wx, wy, wz] = [qw * qx, qw * qy, qw * qz];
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

const transformPoint = (m: Matrix, p: Vec3): Vec3 => [
  m[0]! * p[0] + m[4]! * p[1] + m[8]! * p[2] + m[12]!,
  m[1]! * p[0] + m[5]! * p[1] + m[9]! * p[2] + m[13]!,
  m[2]! * p[0] + m[6]! * p[1] + m[10]! * p[2] + m[14]!,
];

function transformDirection(m: Matrix, d: Vec3): Vec3 {
  const x = m[0]! * d[0] + m[4]! * d[1] + m[8]! * d[2];
  const y = m[1]! * d[0] + m[5]! * d[1] + m[9]! * d[2];
  const z = m[2]! * d[0] + m[6]! * d[1] + m[10]! * d[2];
  const length = Math.hypot(x, y, z) || 1;
  return [x / length, y / length, z / length];
}

function parseGltf(gltf: GltfJson, buffers: ArrayBuffer[]): SwordMesh {
  const builder = new MeshBuilder();
  const nodes = gltf.nodes ?? [];
  const roots = gltf.scenes?.[gltf.scene ?? 0]?.nodes ?? nodes.map((_, index) => index);

  const visit = (index: number, parent: Matrix, depth: number) => {
    const node = nodes[index];
    if (!node || depth > 32) return;
    const world = multiply(parent, localMatrix(node));
    if (node.mesh !== undefined) drawMesh(gltf, buffers, builder, node.mesh, world);
    for (const child of node.children ?? []) visit(child, world, depth + 1);
  };
  for (const root of roots) visit(root, IDENTITY, 0);
  // 노드가 없는 파일은 메시를 그대로 그립니다.
  if (nodes.length === 0) (gltf.meshes ?? []).forEach((_, index) => drawMesh(gltf, buffers, builder, index, IDENTITY));

  const result = builder.build();
  if (result.positions.length === 0) throw new Error('glTF 파일에 그릴 삼각형이 없습니다.');
  return result;
}

function drawMesh(gltf: GltfJson, buffers: ArrayBuffer[], builder: MeshBuilder, meshIndex: number, world: Matrix) {
  for (const primitive of gltf.meshes?.[meshIndex]?.primitives ?? []) {
    if ((primitive.mode ?? 4) !== 4) continue;
    const positionIndex = primitive.attributes?.POSITION;
    if (positionIndex === undefined) continue;
    const material = gltf.materials?.[primitive.material ?? -1];
    if (material?.alphaMode === 'BLEND') continue;
    const positions = readAccessor(gltf, buffers, positionIndex);
    const normalIndex = primitive.attributes?.NORMAL;
    const normals = normalIndex === undefined ? undefined : readAccessor(gltf, buffers, normalIndex);
    const uvIndex = primitive.attributes?.TEXCOORD_0;
    const uvs = uvIndex === undefined ? undefined : readAccessor(gltf, buffers, uvIndex);
    const indices =
      primitive.indices === undefined
        ? Array.from({ length: positions.length / 3 }, (_, i) => i)
        : Array.from(readAccessor(gltf, buffers, primitive.indices));
    const surface = materialOf(material);
    const point = (i: number): Vec3 =>
      transformPoint(world, [positions[i * 3]!, positions[i * 3 + 1]!, positions[i * 3 + 2]!]);
    const normal = (n: Float32Array, i: number): Vec3 =>
      transformDirection(world, [n[i * 3]!, n[i * 3 + 1]!, n[i * 3 + 2]!]);
    const uv = (t: Float32Array, i: number): Uv => [t[i * 2]!, t[i * 2 + 1]!];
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

const COMPONENTS: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };

function readAccessor(gltf: GltfJson, buffers: ArrayBuffer[], index: number): Float32Array {
  const accessor = gltf.accessors?.[index];
  if (!accessor) throw new Error(`glTF 접근자 ${index}가 없습니다.`);
  const view = accessor.bufferView === undefined ? undefined : gltf.bufferViews?.[accessor.bufferView];
  const source = buffers[view?.buffer ?? 0];
  if (!view || !source) throw new Error(`glTF 접근자 ${index}의 버퍼가 없습니다.`);
  const bin = new DataView(source);
  const size = COMPONENTS[accessor.type] ?? 1;
  const bytes = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }[accessor.componentType];
  if (!bytes) throw new Error(`glTF 접근자 ${index}의 자료형을 읽을 수 없습니다.`);
  const stride = view.byteStride ?? size * bytes;
  const base = (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0);
  const out = new Float32Array(accessor.count * size);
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

/** 재질 하나를 무대의 [바탕색, 금속성, 거칠기]로. 반사색·광택 방식은 반사색을 바탕색, 금속 1, 거칠기 1-광택으로 읽습니다. */
function materialOf(material: GltfMaterial | undefined): MeshMaterial {
  const specGloss = material?.extensions?.KHR_materials_pbrSpecularGlossiness;
  if (specGloss) {
    const [r = 0.8, g = 0.8, b = 0.8] = specGloss.specularFactor ?? [];
    return { color: [r, g, b], metal: 1, rough: 1 - (specGloss.glossinessFactor ?? 0.5) };
  }
  const pbr = material?.pbrMetallicRoughness;
  const [r = 0.8, g = 0.8, b = 0.8] = pbr?.baseColorFactor ?? [];
  const textured = pbr?.metallicRoughnessTexture !== undefined;
  return { color: [r, g, b], metal: pbr?.metallicFactor ?? 1, rough: pbr?.roughnessFactor ?? (textured ? 1 : 0.4) };
}
