/**
 * 3D 무대가 그리는 메시. 삼각형마다 꼭짓점 3개를 펼쳐 둔(인덱스 없는) 배열입니다.
 * material은 꼭짓점마다 [금속성 0~1, 거칠기 0~1]입니다.
 */
export interface SwordMesh {
  positions: Float32Array;
  normals: Float32Array;
  colors: Float32Array;
  materials: Float32Array;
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

  triangle(a: Vec3, b: Vec3, c: Vec3, material: MeshMaterial, normals?: readonly [Vec3, Vec3, Vec3]) {
    const face = normalize(cross(sub(b, a), sub(c, a)));
    const points = [a, b, c];
    for (let i = 0; i < 3; i++) {
      const point = points[i]!;
      this.p.push(point[0], point[1], point[2]);
      const normal = normals ? normals[i]! : face;
      this.n.push(normal[0], normal[1], normal[2]);
      this.c.push(...material.color);
      this.m.push(material.metal, material.rough);
    }
  }

  /** 네 점 a→b→c→d(반시계)로 된 사각형 */
  quad(a: Vec3, b: Vec3, c: Vec3, d: Vec3, material: MeshMaterial) {
    this.triangle(a, b, c, material);
    this.triangle(a, c, d, material);
  }

  build(): SwordMesh {
    return {
      positions: new Float32Array(this.p),
      normals: new Float32Array(this.n),
      colors: new Float32Array(this.c),
      materials: new Float32Array(this.m),
    };
  }
}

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
