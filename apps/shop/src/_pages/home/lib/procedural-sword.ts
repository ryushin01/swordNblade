// 삼각형을 모으는 도구와 타입입니다.
import { MeshBuilder, type MeshMaterial, normalize, type SwordMesh, type Vec3 } from './mesh';

// 재질들입니다: 강철(칼날), 금(가드·폼멜), 가죽(손잡이), 끈(손잡이 끝 고리).
const STEEL: MeshMaterial = { color: [0.86, 0.88, 0.92], metal: 1, rough: 0.18 };
const GOLD: MeshMaterial = { color: [0.83, 0.64, 0.32], metal: 1, rough: 0.3 };
const LEATHER: MeshMaterial = { color: [0.16, 0.11, 0.08], metal: 0, rough: 0.8 };
const WRAP: MeshMaterial = { color: [0.08, 0.07, 0.07], metal: 0, rough: 0.6 };

/**
 * 단면(xz 평면의 점들)을 y 높이마다 이어 붙여 기둥의 옆면을 만듭니다(로프트). 단면 점 수는 모두 같아야 합니다.
 */
function loft(
  builder: MeshBuilder,
  rings: Array<{ y: number; points: Array<[number, number]> }>,
  material: MeshMaterial,
) {
  // 이웃한 두 단면(아래·위) 사이를 사각형으로 메웁니다.
  for (let r = 0; r < rings.length - 1; r++) {
    const lower = rings[r]!;
    const upper = rings[r + 1]!;
    const count = lower.points.length;
    for (let i = 0; i < count; i++) {
      // 다음 점입니다. 마지막 점의 다음은 첫 점으로 돌아옵니다(% 연산).
      const j = (i + 1) % count;
      // 아래 단면의 두 점과 위 단면의 두 점으로 사각형 하나를 만듭니다.
      const a: Vec3 = [lower.points[i]![0], lower.y, lower.points[i]![1]];
      const b: Vec3 = [lower.points[j]![0], lower.y, lower.points[j]![1]];
      const c: Vec3 = [upper.points[j]![0], upper.y, upper.points[j]![1]];
      const d: Vec3 = [upper.points[i]![0], upper.y, upper.points[i]![1]];
      builder.quad(a, b, c, d, material);
    }
  }
}

/**
 * 단면을 한 점으로 모아 덮습니다(칼끝·마구리).
 */
function cap(
  builder: MeshBuilder,
  ring: { y: number; points: Array<[number, number]> },
  tip: Vec3,
  material: MeshMaterial,
  // 면이 바깥을 보도록 감는 방향을 뒤집을지입니다.
  flip = false,
) {
  const count = ring.points.length;
  for (let i = 0; i < count; i++) {
    const j = (i + 1) % count;
    const a: Vec3 = [ring.points[i]![0], ring.y, ring.points[i]![1]];
    const b: Vec3 = [ring.points[j]![0], ring.y, ring.points[j]![1]];
    // 꼭짓점 순서(시계/반시계)가 면의 앞뒤를 정합니다.
    if (flip) builder.triangle(b, a, tip, material);
    else builder.triangle(a, b, tip, material);
  }
}

/**
 * 원 모양 단면의 점들입니다(sides각형).
 */
const circle = (radius: number, sides: number): Array<[number, number]> =>
  Array.from({ length: sides }, (_, i) => {
    const angle = (i / sides) * Math.PI * 2;
    return [Math.cos(angle) * radius, -Math.sin(angle) * radius];
  });

/**
 * 직사각 단면(가로 w, 깊이 d)의 네 점입니다.
 */
const rect = (w: number, d: number): Array<[number, number]> => [
  [-w, -d],
  [w, -d],
  [w, d],
  [-w, d],
];

/**
 * 직접 모델링한 검(아밍 소드 모양)입니다: 마름모 단면의 곧은 양날, 끝이 살짝 아래로 굽은 가드, 가죽을 감은 손잡이, 둥근 폼멜.
 * 칼끝이 +y, 가드가 y=0입니다. 무대가 크기와 자리를 맞추므로 단위는 상관없습니다.
 * 모델 파일을 받지 못했을 때 쓰는 대안이라, 파일 없이 코드만으로 만듭니다.
 */
export function buildProceduralSword(): SwordMesh {
  const builder = new MeshBuilder();

  // 칼날: 마름모 단면(양쪽 날, 앞뒤 등줄). 아래에서 위로 갈수록 조금씩 좁아지다 칼끝에서 모입니다.
  const bladeLength = 1;
  const steps = 14;
  const blade: Array<{ y: number; points: Array<[number, number]> }> = [];
  for (let i = 0; i <= steps; i++) {
    // t는 0(뿌리)에서 1(끝)로 가는 비율입니다.
    const t = i / steps;
    const y = 0.02 + t * bladeLength * 0.86;
    // 위로 갈수록 폭과 두께를 줄입니다.
    const width = 0.064 * (1 - 0.3 * t);
    const thick = 0.013 * (1 - 0.35 * t);
    blade.push({
      y,
      points: [
        [-width, 0],
        [0, -thick],
        [width, 0],
        [0, thick],
      ],
    });
  }
  // 단면들을 이어 옆면을 만들고, 위는 칼끝 한 점으로, 아래는 뒤집어서 덮습니다.
  loft(builder, blade, STEEL);
  cap(builder, blade[blade.length - 1]!, [0, 0.02 + bladeLength, 0], STEEL);
  cap(builder, blade[0]!, [0, 0.02, 0], STEEL, true);

  // 가드: 가운데가 두툼하고 양 끝이 아래로 살짝 굽은 막대(옆으로 누운 기둥을 여러 마디로).
  const segments = 10;
  const half = 0.2;
  const guard: Vec3[][] = [];
  for (let i = 0; i <= segments; i++) {
    const x = -half + (i / segments) * half * 2;
    // 끝으로 갈수록 아래로 굽는 정도입니다(제곱이라 가운데는 평평하고 끝에서 많이 굽음).
    const bend = -0.035 * (x / half) ** 2;
    // 가운데가 두껍고 끝이 얇은 높이입니다.
    const h = 0.018 + 0.012 * (1 - Math.abs(x / half));
    const d = 0.022;
    guard.push([
      [x, bend - h, d],
      [x, bend - h, -d],
      [x, bend + h, -d],
      [x, bend + h, d],
    ]);
  }
  // 이웃한 마디 사이를 사각형 네 면으로 메웁니다.
  for (let i = 0; i < segments; i++) {
    const left = guard[i]!;
    const right = guard[i + 1]!;
    for (let k = 0; k < 4; k++) {
      const n = (k + 1) % 4;
      builder.quad(left[k]!, right[k]!, right[n]!, left[n]!, GOLD);
    }
  }
  // 양 끝을 사각형으로 막습니다. 왼쪽 끝은 면이 바깥을 보게 순서를 뒤집습니다.
  for (const [end, flip] of [
    [guard[0]!, true],
    [guard[segments]!, false],
  ] as const) {
    const [a, b, c, d] = end;
    if (flip) builder.quad(a!, d!, c!, b!, GOLD);
    else builder.quad(a!, b!, c!, d!, GOLD);
  }

  // 손잡이: 팔각 기둥에 감은 끈의 마디(굵기를 번갈아).
  const grip: Array<{ y: number; points: Array<[number, number]> }> = [];
  const wraps = 9;
  for (let i = 0; i <= wraps * 2; i++) {
    const y = -0.03 - (i / (wraps * 2)) * 0.27;
    grip.push({ y, points: circle(i % 2 === 0 ? 0.026 : 0.03, 8) });
  }
  // 위에서 아래로 만든 단면을 뒤집어(아래→위) 면이 바깥을 보게 합니다. slice()로 복사한 뒤 뒤집어 원본을 바꾸지 않습니다.
  loft(builder, grip.slice().reverse(), LEATHER);
  // 손잡이 위아래 금속 고리입니다.
  loft(
    builder,
    [
      { y: -0.04, points: circle(0.034, 12) },
      { y: -0.012, points: circle(0.034, 12) },
    ],
    GOLD,
  );
  loft(
    builder,
    [
      { y: -0.31, points: circle(0.033, 12) },
      { y: -0.29, points: circle(0.033, 12) },
    ],
    WRAP,
  );

  // 폼멜(손잡이 끝의 추): 낮은 다각 구(위도·경도 마디). 부드러운 법선으로 둥글게 빛나게 합니다.
  const center: Vec3 = [0, -0.355, 0];
  const radius = 0.05;
  const lat = 8;
  const lon = 14;
  // 위도 i, 경도 j의 구 위의 점입니다. 세로를 0.85배로 눌러 살짝 납작합니다.
  const point = (i: number, j: number): Vec3 => {
    const theta = (i / lat) * Math.PI;
    const phi = (j / lon) * Math.PI * 2;
    return [
      center[0] + radius * Math.sin(theta) * Math.cos(phi),
      center[1] + radius * 0.85 * Math.cos(theta),
      center[2] - radius * Math.sin(theta) * Math.sin(phi),
    ];
  };
  // 그 점의 법선(중심에서 바깥으로 향하는 방향)입니다.
  const normalAt = (p: Vec3): Vec3 => normalize([p[0] - center[0], (p[1] - center[1]) / 0.72, p[2] - center[2]]);
  // 위도·경도 칸마다 삼각형 둘을 더합니다. 맨 위와 맨 아래 칸은 한 점으로 모이므로 삼각형 하나만 씁니다.
  for (let i = 0; i < lat; i++) {
    for (let j = 0; j < lon; j++) {
      const a = point(i, j);
      const b = point(i + 1, j);
      const c = point(i + 1, j + 1);
      const d = point(i, j + 1);
      if (i > 0) builder.triangle(a, b, d, GOLD, [normalAt(a), normalAt(b), normalAt(d)]);
      if (i < lat - 1) builder.triangle(b, c, d, GOLD, [normalAt(b), normalAt(c), normalAt(d)]);
    }
  }

  // 가드 가운데의 장식 판(칼날 뿌리를 감쌈)입니다.
  loft(
    builder,
    [
      { y: -0.012, points: rect(0.06, 0.03) },
      { y: 0.045, points: rect(0.04, 0.02) },
    ],
    GOLD,
  );
  return builder.build();
}
