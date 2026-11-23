/**
 * 3D 무대가 그리는 메시. 삼각형마다 꼭짓점 3개를 펼쳐 둔(인덱스 없는) 배열입니다.
 * material은 꼭짓점마다 [금속성 0~1, 거칠기 0~1]입니다.
 */
export interface SwordMesh {
  positions: Float32Array;
  normals: Float32Array;
  colors: Float32Array;
  materials: Float32Array;
  /** 꼭짓점마다 텍스처 좌표(u, v). 있으면 textures와 함께 씁니다. */
  uvs?: Float32Array;
  /** 모델 파일에서 받은 그림: 바탕색, 금속성·거칠기(초록=거칠기, 파랑=금속성) */
  textures?: { baseColor?: ImageBitmap; metalRough?: ImageBitmap };
}

/** 재질 하나: 바탕색(0~1 RGB), 금속성, 거칠기 */
export interface MeshMaterial {
  color: readonly [number, number, number];
  metal: number;
  rough: number;
}

/** 삼각형을 모아 SwordMesh를 만듭니다. 법선은 넣지 않으면 면 법선(각진 그림자)을 씁니다. */
export class MeshBuilder {
  private readonly p: number[] = [];
  private readonly n: number[] = [];
  private readonly c: number[] = [];
  private readonly m: number[] = [];
  private readonly t: number[] = [];

  triangle(
    a: Vec3,
    b: Vec3,
    c: Vec3,
    material: MeshMaterial,
    normals?: readonly [Vec3, Vec3, Vec3],
    uvs?: readonly [Uv, Uv, Uv],
  ) {
    const face = normalize(cross(sub(b, a), sub(c, a)));
    const points = [a, b, c];
    for (let i = 0; i < 3; i++) {
      const point = points[i]!;
      this.p.push(point[0], point[1], point[2]);
      const normal = normals ? normals[i]! : face;
      this.n.push(normal[0], normal[1], normal[2]);
      this.c.push(...material.color);
      this.m.push(material.metal, material.rough);
      this.t.push(uvs ? uvs[i]![0] : 0, uvs ? uvs[i]![1] : 0);
    }
  }

  /** 네 점 a→b→c→d(반시계)로 된 사각형 */
  quad(a: Vec3, b: Vec3, c: Vec3, d: Vec3, material: MeshMaterial) {
    this.triangle(a, b, c, material);
    this.triangle(a, c, d, material);
  }

  build(): SwordMesh {
    return {
      ...(this.t.some((value) => value !== 0) ? { uvs: new Float32Array(this.t) } : {}),
      positions: new Float32Array(this.p),
      normals: new Float32Array(this.n),
      colors: new Float32Array(this.c),
      materials: new Float32Array(this.m),
    };
  }
}

export type Uv = readonly [number, number];
export type Vec3 = readonly [number, number, number];

export const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export function normalize(v: Vec3): Vec3 {
  const length = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / length, v[1] / length, v[2] / length];
}

/**
 * 메시를 원점 가운데로 옮기고 세로 길이가 height가 되게 줄이거나 늘립니다.
 * 직접 만든 검과 바꿔 넣은 모델 파일이 같은 자리·크기로 놓이게 합니다.
 */
export function fitMesh(mesh: SwordMesh, height: number): SwordMesh {
  const { positions } = mesh;
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) {
    for (let axis = 0; axis < 3; axis++) {
      const value = positions[i + axis]!;
      if (value < min[axis]!) min[axis] = value;
      if (value > max[axis]!) max[axis] = value;
    }
  }
  const size = max[1]! - min[1]! || 1;
  const scale = height / size;
  const center = [0, 1, 2].map((axis) => (min[axis]! + max[axis]!) / 2);
  const fitted = new Float32Array(positions.length);
  for (let i = 0; i < positions.length; i++) fitted[i] = (positions[i]! - center[i % 3]!) * scale;
  return { ...mesh, positions: fitted };
}

/**
 * 모델 파일마다 제각각인 방향을 맞춥니다: 가장 긴 축(칼 길이 방향)을 +Y로 세우고, 날밑(가장 넓게 뻗은 곳)에서
 * 먼 쪽 끝(칼끝)이 위로 가게 합니다. 파일 루트의 기울임이나 뒤집힘과 상관없이 무대에 똑바로 놓이게 합니다.
 */
export function alignSwordUp(mesh: SwordMesh): SwordMesh {
  const { positions, normals } = mesh;
  const count = positions.length / 3;
  if (count === 0) return mesh;
  const mean = [0, 0, 0];
  for (let i = 0; i < positions.length; i++) mean[i % 3]! += positions[i]! / count;
  // 공분산의 가장 큰 고유 벡터(거듭제곱법)가 칼 길이 방향입니다.
  const cov = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (let i = 0; i < positions.length; i += 3) {
    const d = [positions[i]! - mean[0]!, positions[i + 1]! - mean[1]!, positions[i + 2]! - mean[2]!];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) cov[r * 3 + c]! += d[r]! * d[c]!;
  }
  let axis: Vec3 = [0.3, 1, 0.2];
  for (let step = 0; step < 40; step++) {
    axis = normalize([
      cov[0]! * axis[0] + cov[1]! * axis[1] + cov[2]! * axis[2],
      cov[3]! * axis[0] + cov[4]! * axis[1] + cov[5]! * axis[2],
      cov[6]! * axis[0] + cov[7]! * axis[1] + cov[8]! * axis[2],
    ]);
  }
  // 날밑: 축에서 가장 멀리 떨어진 꼭짓점. 칼끝은 날밑에서 먼 쪽 끝입니다.
  let tMin = Infinity;
  let tMax = -Infinity;
  let guardT = 0;
  let widest = -1;
  for (let i = 0; i < positions.length; i += 3) {
    const d = [positions[i]! - mean[0]!, positions[i + 1]! - mean[1]!, positions[i + 2]! - mean[2]!];
    const t = d[0]! * axis[0] + d[1]! * axis[1] + d[2]! * axis[2];
    const radial = Math.hypot(d[0]! - axis[0] * t, d[1]! - axis[1] * t, d[2]! - axis[2] * t);
    if (t < tMin) tMin = t;
    if (t > tMax) tMax = t;
    if (radial > widest) {
      widest = radial;
      guardT = t;
    }
  }
  const up: Vec3 = tMax - guardT >= guardT - tMin ? axis : [-axis[0], -axis[1], -axis[2]];
  // up을 +Y로 보내는 회전(로드리게스). 거의 같은 방향이면 그대로, 정반대면 x축 180도.
  const dot = up[1];
  const k = cross(up, [0, 1, 0]);
  const rotate = (x: number, y: number, z: number): Vec3 => {
    if (dot > 0.99999) return [x, y, z];
    if (dot < -0.99999) return [x, -y, -z];
    const v: Vec3 = [x, y, z];
    const kv = cross(k, v);
    const kkv = cross(k, kv);
    const f = 1 / (1 + dot);
    return [x + kv[0] + kkv[0] * f, y + kv[1] + kkv[1] * f, z + kv[2] + kkv[2] * f];
  };
  const turnedPositions = new Float32Array(positions.length);
  const turnedNormals = new Float32Array(normals.length);
  for (let i = 0; i < positions.length; i += 3) {
    turnedPositions.set(
      rotate(positions[i]! - mean[0]!, positions[i + 1]! - mean[1]!, positions[i + 2]! - mean[2]!),
      i,
    );
    turnedNormals.set(rotate(normals[i]!, normals[i + 1]!, normals[i + 2]!), i);
  }
  return { ...mesh, positions: turnedPositions, normals: turnedNormals };
}
