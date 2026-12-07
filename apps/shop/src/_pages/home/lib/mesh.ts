/**
 * 3D 무대가 그리는 메시(모델의 표면)입니다. 삼각형마다 꼭짓점 3개를 펼쳐 둔(인덱스 없는) 숫자 배열입니다.
 * Float32Array는 32비트 실수만 담는 배열로, 그래픽 카드(GPU)에 그대로 넘길 수 있습니다.
 */
export interface SwordMesh {
  // 꼭짓점 위치입니다(x, y, z가 차례로).
  positions: Float32Array;
  // 꼭짓점의 법선(면이 바라보는 방향)입니다. 빛 계산에 씁니다.
  normals: Float32Array;
  // 꼭짓점 색(r, g, b, 0~1)입니다.
  colors: Float32Array;
  // 꼭짓점마다 [금속성 0~1, 거칠기 0~1]입니다.
  materials: Float32Array;
  // 꼭짓점마다 텍스처 좌표(u, v)입니다. 있으면 textures와 함께 씁니다.
  uvs?: Float32Array;
  // 모델 파일에서 받은 그림입니다: 바탕색, 금속성·거칠기(초록=거칠기, 파랑=금속성).
  textures?: { baseColor?: ImageBitmap; metalRough?: ImageBitmap };
}

/**
 * 재질 하나입니다: 바탕색(0~1 RGB), 금속성, 거칠기.
 */
export interface MeshMaterial {
  color: readonly [number, number, number];
  metal: number;
  rough: number;
}

/**
 * 삼각형을 하나씩 모아 SwordMesh를 만드는 도구입니다. 법선은 넣지 않으면 면 법선(각진 그림자)을 씁니다.
 */
export class MeshBuilder {
  // 위치·법선·색·재질·텍스처 좌표를 모으는 배열입니다. 마지막에 Float32Array로 바꿉니다.
  private readonly p: number[] = [];
  private readonly n: number[] = [];
  private readonly c: number[] = [];
  private readonly m: number[] = [];
  private readonly t: number[] = [];

  // 삼각형 하나를 더합니다.
  triangle(
    a: Vec3,
    b: Vec3,
    c: Vec3,
    material: MeshMaterial,
    normals?: readonly [Vec3, Vec3, Vec3],
    uvs?: readonly [Uv, Uv, Uv],
  ) {
    // 면 법선: 두 변의 외적(cross)을 구해 길이 1로 맞춥니다. 외적은 두 방향에 모두 수직인 방향을 줍니다.
    const face = normalize(cross(sub(b, a), sub(c, a)));
    const points = [a, b, c];
    // 꼭짓점 세 개를 차례로 넣습니다.
    for (let i = 0; i < 3; i++) {
      const point = points[i]!;
      this.p.push(point[0], point[1], point[2]);
      // 법선을 받았으면 그것을(부드러운 음영), 아니면 면 법선을 씁니다.
      const normal = normals ? normals[i]! : face;
      this.n.push(normal[0], normal[1], normal[2]);
      this.c.push(...material.color);
      this.m.push(material.metal, material.rough);
      // 텍스처 좌표가 없으면 0을 넣어 자리를 맞춥니다.
      this.t.push(uvs ? uvs[i]![0] : 0, uvs ? uvs[i]![1] : 0);
    }
  }

  /**
   * 네 점 a→b→c→d(반시계)로 된 사각형을 삼각형 둘로 나눠 더합니다.
   */
  quad(a: Vec3, b: Vec3, c: Vec3, d: Vec3, material: MeshMaterial) {
    this.triangle(a, b, c, material);
    this.triangle(a, c, d, material);
  }

  // 모은 값을 메시로 만듭니다.
  build(): SwordMesh {
    return {
      // 텍스처 좌표가 하나라도 있으면(0이 아닌 값) uvs를 넣습니다.
      ...(this.t.some((value) => value !== 0) ? { uvs: new Float32Array(this.t) } : {}),
      positions: new Float32Array(this.p),
      normals: new Float32Array(this.n),
      colors: new Float32Array(this.c),
      materials: new Float32Array(this.m),
    };
  }
}

// 텍스처 좌표와 3차원 벡터의 타입입니다. readonly 튜플이라 길이와 순서가 고정됩니다.
export type Uv = readonly [number, number];
export type Vec3 = readonly [number, number, number];

// 벡터 빼기입니다.
export const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
// 벡터 외적입니다.
export const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
// 벡터를 길이 1로 맞춥니다. 길이가 0이면 1로 나눠 오류(NaN)를 피합니다.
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
  // 축마다 가장 작은 값과 가장 큰 값을 찾습니다(모델을 감싸는 상자).
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) {
    for (let axis = 0; axis < 3; axis++) {
      const value = positions[i + axis]!;
      if (value < min[axis]!) min[axis] = value;
      if (value > max[axis]!) max[axis] = value;
    }
  }
  // 세로(y) 길이입니다. 0이면 1로 봅니다.
  const size = max[1]! - min[1]! || 1;
  // 원하는 높이가 되게 하는 배율입니다.
  const scale = height / size;
  // 상자의 가운데 점입니다.
  const center = [0, 1, 2].map((axis) => (min[axis]! + max[axis]!) / 2);
  // 가운데를 원점으로 옮기고 배율을 곱한 새 위치 배열을 만듭니다(원본은 바꾸지 않음).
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
  // 꼭짓점 수입니다.
  const count = positions.length / 3;
  if (count === 0) return mesh;
  // 모든 꼭짓점의 평균 위치(무게 중심)입니다.
  const mean = [0, 0, 0];
  for (let i = 0; i < positions.length; i++) mean[i % 3]! += positions[i]! / count;
  // 공분산 행렬을 만듭니다. 공분산의 가장 큰 고유 벡터(거듭제곱법)가 점들이 가장 길게 퍼진 방향, 곧 칼 길이 방향입니다.
  const cov = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (let i = 0; i < positions.length; i += 3) {
    const d = [positions[i]! - mean[0]!, positions[i + 1]! - mean[1]!, positions[i + 2]! - mean[2]!];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) cov[r * 3 + c]! += d[r]! * d[c]!;
  }
  // 거듭제곱법: 아무 벡터에 행렬을 여러 번 곱하면 가장 큰 고유 벡터 방향으로 모입니다. 40번이면 충분합니다.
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
    // 이 점이 축 위에서 어디쯤인지(t)와, 축에서 얼마나 떨어졌는지(radial)를 구합니다.
    const t = d[0]! * axis[0] + d[1]! * axis[1] + d[2]! * axis[2];
    const radial = Math.hypot(d[0]! - axis[0] * t, d[1]! - axis[1] * t, d[2]! - axis[2] * t);
    if (t < tMin) tMin = t;
    if (t > tMax) tMax = t;
    if (radial > widest) {
      widest = radial;
      guardT = t;
    }
  }
  // 날밑에서 더 먼 쪽이 칼끝입니다. 그쪽이 '위'가 되게 축의 방향을 정합니다.
  const up: Vec3 = tMax - guardT >= guardT - tMin ? axis : [-axis[0], -axis[1], -axis[2]];
  // up을 +Y로 보내는 회전(로드리게스 공식)입니다. 거의 같은 방향이면 그대로, 정반대면 x축 180도 회전입니다.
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
  // 모든 위치(중심을 뺀 값)와 법선을 돌려 새 배열에 담습니다.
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
