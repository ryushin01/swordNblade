// 도검 그림 설정(칼날·코등이·손잡이 등의 치수와 모양)의 타입입니다.
import type { SwordArt } from '@snb/domain';

/**
 * 점 하나입니다.
 * 좌표계: 단위는 mm, 칼날 밑동이 y=0, 칼끝은 y=-length(위쪽), 손잡이는 +y(아래쪽)입니다.
 * 등(spine)은 -x 쪽, 날(edge)은 +x 쪽입니다. SVG는 y가 아래로 갈수록 커지므로 칼끝이 음수입니다.
 */
export interface Point {
  x: number;
  y: number;
}

// 칼날 외곽선을 몇 조각으로 나눠 그릴지입니다. 많을수록 곡선이 매끄럽습니다.
const SAMPLES = 64;

/**
 * 가지 하나가 칼날 밖으로 뻗는 길이(칼날 너비에 대한 배율)입니다. 그림 범위도 이 값으로 넓힙니다.
 */
const BRANCH_REACH = 1.5;

/**
 * 점 목록을 SVG path의 d 글자로 바꿉니다. 첫 점은 M(이동), 나머지는 L(선), close면 Z(닫기)를 붙입니다.
 */
export const pointsToPath = (points: Point[], close = true): string =>
  // toFixed(2)로 소수 둘째 자리까지만 적어 SVG 글자 수를 줄입니다.
  points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(' ') + (close ? ' Z' : '');

/**
 * 부드러운 계단 함수입니다. t가 from 이하면 0, to 이상이면 1이고, 그 사이는 S자 곡선으로 매끄럽게 이어집니다.
 * "어느 구간에서 서서히 켜지는 효과"를 만들 때 씁니다.
 */
const smoothstep = (from: number, to: number, t: number) => {
  // 0~1 사이로 자른 진행률입니다.
  const x = Math.min(1, Math.max(0, (t - from) / (to - from)));
  return x * x * (3 - 2 * x);
};

/**
 * 칼날 가운데 선의 x입니다. t는 밑동(0)~칼끝(1)입니다.
 * 휘어짐(음수면 날 쪽으로 휨)과 물결을 더합니다. 물결은 칼끝에서 잦아듭니다.
 */
export function bladeCenterX(art: SwordArt, t: number): number {
  const { curve, wave = 0, waves = 7 } = art.blade;
  // 사인 함수로 물결을 만들고, 칼끝 12% 구간에서 서서히 0으로 줄입니다.
  const waveX = wave ? wave * Math.sin(t * waves * Math.PI * 2) * (1 - smoothstep(0.88, 1, t)) : 0;
  // 휘어짐은 t의 제곱에 비례해 끝으로 갈수록 크게 휩니다.
  return -curve * t * t + waveX;
}

/**
 * 칼날 너비입니다. 끝으로 갈수록 가늘어지고(distal taper), 넓어짐(flare)·불룩함(bulge)을 반영합니다.
 */
export function bladeWidthAt(art: SwordArt, t: number): number {
  const { width, flare = 1, bulge = 0 } = art.blade;
  // 끝에서는 밑동 너비의 70%가 됩니다.
  const taper = 1 - 0.3 * t;
  const flareFactor = 1 + (flare - 1) * smoothstep(0.15, 0.85, t);
  // 종 모양 곡선(가우시안)으로 t=0.35 부근만 불룩하게 합니다.
  const bulgeFactor = 1 + bulge * Math.exp(-(((t - 0.35) / 0.14) ** 2));
  return width * taper * flareFactor * bulgeFactor;
}

/**
 * 칼끝 모양마다 칼끝 부분의 길이입니다(칼날 너비에 대한 배율).
 * switch가 모든 모양을 다루므로 TypeScript가 "빠진 경우 없음"을 확인해 줍니다.
 */
function tipLength(art: SwordArt): number {
  const { width, tip } = art.blade;
  switch (tip) {
    case 'kissaki':
      return width * 1.4;
    case 'spear':
      return width * 1.7;
    case 'round':
      return width * 0.6;
    case 'sickle':
      return width * 1.2;
    case 'square':
      return width * 0.06;
    case 'clip':
      return width * 1.8;
    case 'hook':
      return width * 1.4;
    case 'needle':
      return width * 4;
    case 'fork':
      return width * 1.1;
    case 'angled':
      return width * 0.9;
  }
}

/**
 * 칼끝 부분이 시작되는 위치(t)입니다. 이보다 밑동 쪽이 칼날 몸통입니다.
 */
export function bladeTipStart(art: SwordArt): number {
  return 1 - tipLength(art) / art.blade.length;
}

/**
 * 칼날 몸통 위의 한 점입니다. t는 밑동(0)~칼끝(1), ratio는 등(0)~날(1) 쪽으로 잰 너비 비율입니다.
 */
export function bladePoint(art: SwordArt, t: number, ratio: number): Point {
  const w = bladeWidthAt(art, t);
  return { x: bladeCenterX(art, t) - w / 2 + w * ratio, y: -t * art.blade.length };
}

/**
 * 칼날을 따라가는 선입니다. from~to 구간에서 너비 비율 ratio 자리를 잇습니다.
 */
export function bladeLine(art: SwordArt, from: number, to: number, ratio: number, steps = 24): Point[] {
  // Array.from({ length: n }, 함수)는 "함수를 n번 불러 배열을 만드는" 방법입니다.
  return Array.from({ length: steps + 1 }, (_, i) => bladePoint(art, from + ((to - from) * i) / steps, ratio));
}

/**
 * 칼날 외곽선입니다. 등 쪽을 밑동→끝, 날 쪽을 끝→밑동 순서로 돌려줘 한 바퀴 도는 폴리곤이 됩니다.
 */
export function bladeOutline(art: SwordArt): Point[] {
  const { length, edge, tip } = art.blade;
  const tipStart = 1 - tipLength(art) / length;
  const spine: Point[] = [];
  const edgeSide: Point[] = [];

  // 밑동부터 칼끝까지 SAMPLES 조각으로 나눠 양쪽 가장자리 점을 구합니다.
  for (let i = 0; i <= SAMPLES; i += 1) {
    const t = i / SAMPLES;
    const y = -t * length;
    const cx = bladeCenterX(art, t);
    const w = bladeWidthAt(art, t);
    // u는 칼끝 구간 안에서의 진행률입니다(몸통은 0, 칼끝 맨 끝은 1).
    const u = t <= tipStart ? 0 : (t - tipStart) / (1 - tipStart);

    // 외날: 등 쪽은 거의 곧고 날 쪽이 칼끝에서 등으로 모입니다.
    if (edge === 'single') {
      const spineX = cx - w / 2;
      // 몸통과 네모난 칼끝은 너비 그대로 둡니다.
      if (u === 0) {
        spine.push({ x: spineX, y });
        edgeSide.push({ x: spineX + w, y });
      } else if (tip === 'square') {
        spine.push({ x: spineX, y });
        edgeSide.push({ x: spineX + w, y });
      } else if (tip === 'clip') {
        // 등 쪽이 비스듬히 깎여 날 쪽으로 내려오는 클립 포인트입니다.
        const drop = w * 0.55 * u;
        spine.push({ x: spineX + drop, y });
        edgeSide.push({ x: spineX + drop + (w - drop) * Math.sqrt(Math.max(0, 1 - u * u)), y });
      } else if (tip === 'angled') {
        // 등은 곧게 두고 날 쪽만 곧게 깎아 칼끝에서 등과 만납니다(버스터 소드).
        spine.push({ x: spineX, y });
        edgeSide.push({ x: spineX + w * (1 - u), y });
      } else {
        // 일본도 칼끝(kissaki)·둥근 끝은 원호(√(1-u²))로, 나머지는 거의 직선으로 모읍니다.
        const curveIn = tip === 'kissaki' || tip === 'round' ? Math.sqrt(Math.max(0, 1 - u * u)) : Math.pow(1 - u, 0.9);
        spine.push({ x: spineX + w * 0.12 * u * u, y });
        edgeSide.push({ x: spineX + w * 0.12 * u * u + (w - w * 0.12 * u * u) * curveIn, y });
      }
    } else if (tip === 'angled' && u > 0) {
      // 양날이어도 한쪽(날 쪽) 날을 곧게 깎아 다른 쪽 날 끝에서 만납니다(대칭 창끝이 되지 않게).
      spine.push({ x: cx - w / 2, y });
      edgeSide.push({ x: cx - w / 2 + w * (1 - u), y });
    } else {
      // 양날: 가운데 선을 기준으로 양쪽이 대칭으로 좁아집니다.
      let half = w / 2;
      if (u > 0 && tip !== 'square') {
        if (tip === 'fork') half *= 1 - 0.15 * u;
        else if (tip === 'round') half *= Math.sqrt(Math.max(0, 1 - u * u));
        else half *= Math.pow(1 - u, tip === 'needle' ? 0.95 : 0.85);
      }
      spine.push({ x: cx - half, y });
      edgeSide.push({ x: cx + half, y });
    }
  }

  if (tip === 'fork' && edge === 'double') {
    // 두 갈래 칼끝(줄피카르): 칼끝 가운데를 V자로 파 두 갈래로 나눕니다.
    const notch = { x: bladeCenterX(art, 1), y: -length + art.blade.width * 1.1 };
    return [...spine, notch, ...edgeSide.reverse()];
  }
  // 날 쪽 점은 뒤집어 붙여야 외곽선이 한 방향으로 돕니다.
  return [...spine, ...edgeSide.reverse()];
}

/**
 * 하르페(낫 모양 칼)의 갈고리입니다. C는 "베지어 곡선"을 그리는 path 명령입니다.
 */
export function sickleHookPath(art: SwordArt): string {
  const { length, width } = art.blade;
  const t0 = 0.62;
  const y0 = -t0 * length;
  const x0 = bladeCenterX(art, t0) + bladeWidthAt(art, t0) / 2 - 2;
  const reach = width * 2.3;
  return [
    `M${x0} ${y0}`,
    `C${x0 + reach * 0.6} ${y0 - width * 0.9} ${x0 + reach * 1.05} ${y0 - width * 0.1} ${x0 + reach} ${y0 + width * 1.3}`,
    `C${x0 + reach * 0.82} ${y0 + width * 0.45} ${x0 + reach * 0.45} ${y0 - width * 0.05} ${x0} ${y0 + width * 0.55}`,
    'Z',
  ].join(' ');
}

/**
 * 구(호두구) 칼끝의 갈고리입니다. 칼끝에서 등 쪽으로 말려 내려옵니다. 굵은 선으로 그립니다.
 */
export function hookTipPath(art: SwordArt): string {
  const { length, width } = art.blade;
  const x0 = bladeCenterX(art, 1);
  const y0 = -length;
  return `M${x0} ${y0 + width * 0.4} C${x0 - width * 0.4} ${y0 - width * 1.6} ${x0 - width * 2.6} ${y0 - width * 1.4} ${x0 - width * 2.4} ${y0 + width * 0.6}`;
}

/**
 * 칼날 밑동을 감싼 덧쇠 폴리곤입니다(0~to 구간, 칼날보다 조금 넓게).
 */
export function sleevePoints(art: SwordArt, sleeveLength: number): Point[] {
  // 덧쇠는 칼날 길이의 60%를 넘지 않게 합니다.
  const to = Math.min(0.6, sleeveLength / art.blade.length);
  const left: Point[] = [];
  const right: Point[] = [];
  const steps = 12;
  for (let i = 0; i <= steps; i += 1) {
    const t = (to * i) / steps;
    const y = -t * art.blade.length;
    const half = bladeWidthAt(art, t) * 0.56;
    const cx = bladeCenterX(art, t);
    left.push({ x: cx - half, y });
    right.push({ x: cx + half, y });
  }
  return [...left, ...right.reverse()];
}

/**
 * 칼날 위 띠(홈·문양) 폴리곤입니다. from~to 구간, 등에서 offset 비율 위치, 너비 비율로 그립니다.
 */
export function bladeStrip(art: SwordArt, from: number, to: number, offsetRatio: number, widthRatio: number): Point[] {
  const left: Point[] = [];
  const right: Point[] = [];
  const steps = 32;
  for (let i = 0; i <= steps; i += 1) {
    const t = from + ((to - from) * i) / steps;
    const y = -t * art.blade.length;
    const w = bladeWidthAt(art, t);
    const base = bladeCenterX(art, t) - w / 2 + w * offsetRatio;
    // 양 끝은 좁혀 뾰족하게 마무리합니다.
    const end = i === steps ? 0.15 : i === 0 ? 0.6 : 1;
    const half = (w * widthRatio * end) / 2;
    left.push({ x: base - half, y });
    right.push({ x: base + half, y });
  }
  return [...left, ...right.reverse()];
}

/**
 * 날 쪽을 따라가는 물결 모양 선(하몬, 일본도의 담금질 무늬)입니다.
 */
export function hamonPath(art: SwordArt): string {
  const tipStart = 1 - tipLength(art) / art.blade.length;
  const points: Point[] = [];
  const steps = 90;
  for (let i = 0; i <= steps; i += 1) {
    const t = 0.01 + ((tipStart - 0.01) * i) / steps;
    const w = bladeWidthAt(art, t);
    // 주기가 다른 사인 두 개를 더해 손으로 그린 듯 불규칙한 물결을 만듭니다.
    const wave = Math.sin(i * 0.9) * 0.06 + Math.sin(i * 0.37) * 0.04;
    points.push({ x: bladeCenterX(art, t) - w / 2 + w * (0.66 + wave), y: -t * art.blade.length });
  }
  return pointsToPath(points, false);
}

// 손잡이 쪽 부품의 세로 배치입니다(y 좌표, mm).
export interface HiltLayout {
  collarHeight: number;
  guardThickness: number;
  gripStart: number;
  gripEnd: number;
  gripWidth: number;
  pommelEnd: number;
}

/**
 * 코등이 종류마다 두께입니다.
 */
function guardThickness(art: SwordArt): number {
  switch (art.guard.type) {
    case 'disc':
      return Math.max(14, art.guard.width * 0.22);
    case 'plate':
      return Math.max(12, art.guard.width * 0.2);
    case 'cross':
    case 'quillon':
      return 18;
    case 'jian':
      return 30;
    case 'block':
      return 30;
    case 'none':
      return 0;
    case 'dguard':
      return 18;
    case 'swept':
      return 20;
    case 'cup':
      return 26;
    case 'basket':
      return 22;
    case 'katar':
      return 12;
    case 'crescent':
      return 26;
    case 'ring':
      return 16;
    case 'ganja':
      return 24;
  }
}

/**
 * 끝장식(폼멜) 종류마다 높이입니다.
 */
function pommelHeight(art: SwordArt): number {
  switch (art.pommel.type) {
    case 'cap':
      return 20;
    case 'wheel':
    case 'gem':
      return 56;
    case 'lobed':
      return 34;
    case 'ball':
      return 42;
    case 'ring':
      return 60;
    case 'jian':
      return 34;
    case 'none':
      return 0;
    case 'crook':
      return 52;
    case 'beak':
      return 28;
    case 'spike':
      return 44;
  }
}

/**
 * 손잡이 쪽 배치를 계산합니다. 코등이 → 손잡이 → 끝장식 순서로 아래로 쌓입니다.
 */
export function hiltLayout(art: SwordArt): HiltLayout {
  const guard = guardThickness(art);
  const gripStart = guard;
  const gripEnd = gripStart + art.grip.length;
  // 손잡이가 22cm 이상이면 양손검으로 보고 조금 굵게 그립니다.
  const twoHanded = art.grip.length >= 220;
  return {
    collarHeight: art.collar ? Math.max(22, art.blade.width * 0.8) : 0,
    guardThickness: guard,
    gripStart,
    gripEnd,
    // 카타르는 두 옆 막대 사이를 손으로 쥐어 손잡이 폭이 넓습니다.
    gripWidth: art.grip.wrap === 'katar' ? 76 : twoHanded ? 34 : 30,
    pommelEnd: gripEnd + pommelHeight(art),
  };
}

// 사각 범위입니다.
export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

/**
 * 회전하기 전 좌표계에서 그림 전체가 들어가는 범위입니다. 튀어나오는 부품(갈고리·가지·술 등)만큼 넓힙니다.
 */
export function localBounds(art: SwordArt): Bounds {
  const layout = hiltLayout(art);
  const { blade, guard } = art;
  // flare가 1보다 작으면(칼끝으로 좁아지는 친퀘데아) 밑동이 가장 넓습니다.
  const maxWidth = blade.width * Math.max(1, blade.flare ?? 1) * (1 + (blade.bulge ?? 0));
  const halfBlade = maxWidth / 2 + Math.abs(blade.curve) + (blade.wave ?? 0) + (blade.teeth ? blade.width * 0.4 : 0);
  // 두 번째 칼날은 칼등 쪽(왼쪽)에 붙습니다.
  const twin = blade.twin ? blade.twin.gap + blade.twin.width : 0;
  // 열쇠 이빨은 칼끝 날 쪽(오른쪽)으로 나옵니다.
  const keyBit = blade.keyBit ? blade.width * 1.8 : 0;
  const sickle = blade.tip === 'sickle' ? blade.width * 2.4 : 0;
  // 칠지도의 가지는 양옆으로 나옵니다.
  const branch = blade.branches ? blade.width * (BRANCH_REACH + 0.2) : 0;
  const hook = blade.tip === 'hook' ? blade.width * 2.8 : 0;
  // 손등 보호대·바구니는 손잡이 옆(날 쪽)으로 나옵니다.
  const bow = ['dguard', 'swept', 'cup', 'basket'].includes(guard.type) ? layout.gripWidth / 2 + 34 : 0;
  const halfGuard = guard.type === 'katar' ? layout.gripWidth / 2 + 16 : guard.width / 2;
  const crook = art.pommel.type === 'crook' ? 72 : 0;
  const tassel = art.tassel ? 120 : 0;
  return {
    minX: -Math.max(halfBlade + Math.max(hook + twin, branch), halfGuard, crook, 40),
    maxX: Math.max(halfBlade + Math.max(sickle + keyBit, branch), halfGuard, bow, 40) + tassel * 0.7,
    minY: -blade.length - 4 - (hook ? blade.width * 1.8 : 0),
    maxY: layout.pommelEnd + tassel,
  };
}

/**
 * 나란한 두 번째 칼날(twin)의 외곽선입니다. 큰 칼날의 칼등 선을 따라 gap만큼 떨어져 width 너비로 가다가 끝을 뾰족하게 모읍니다.
 * twin이 없으면 null입니다.
 */
export function twinBladeOutline(art: SwordArt): Point[] | null {
  const twin = art.blade.twin;
  if (!twin) return null;
  const end = Math.min(0.98, Math.max(0.2, twin.length ?? 0.9));
  const tipStart = Math.max(0.05, end - (twin.width * 1.8) / art.blade.length);
  const steps = 24;
  const back: Point[] = [];
  const front: Point[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const p = bladePoint(art, (tipStart * i) / steps, 0);
    back.push({ x: p.x - twin.gap - twin.width, y: p.y });
    front.push({ x: p.x - twin.gap, y: p.y });
  }
  const tip = bladePoint(art, end, 0);
  return [...back, { x: tip.x - twin.gap - twin.width * 0.15, y: tip.y }, ...front.reverse()];
}

/**
 * 열쇠 이빨(keyBit)의 외곽선입니다. 칼끝 앞 1할 남짓 구간의 날 쪽에, 바깥쪽으로 칼날 너비의 1.8배만큼 나온 판에 홈 두 개를 파
 * 이빨 셋을 만듭니다. keyBit이 없으면 null입니다.
 */
export function keyBitOutline(art: SwordArt): Point[] | null {
  if (!art.blade.keyBit) return null;
  const from = Math.max(0.5, bladeTipStart(art) - (art.blade.width * 2.2) / art.blade.length);
  const to = Math.max(from + 0.02, bladeTipStart(art) - 0.005);
  const depth = art.blade.width * 1.8;
  // 구간 안의 위치(ratio)와 바깥으로 나온 거리(out)로 점을 만드는 도우미입니다.
  const at = (ratio: number, out: number): Point => {
    const p = bladePoint(art, from + (to - from) * ratio, 1);
    return { x: p.x + out, y: p.y };
  };
  // 이빨의 옆모습입니다. [위치, 나온 거리] 쌍을 따라가면 요철(凹凸) 모양이 됩니다.
  const profile: Array<[number, number]> = [
    [0, depth],
    [0.22, depth],
    [0.22, depth * 0.55],
    [0.4, depth * 0.55],
    [0.4, depth],
    [0.6, depth],
    [0.6, depth * 0.55],
    [0.78, depth * 0.55],
    [0.78, depth],
    [1, depth],
  ];
  return [at(0, 0), ...profile.map(([ratio, out]) => at(ratio, out)), at(1, 0)];
}

/**
 * 칠지도처럼 칼날 양옆으로 엇갈려 뻗은 가지의 외곽선입니다. 한쪽에 branches개(1~4)씩, 밑동 쪽 3할부터 칼끝 앞까지 등·날 쪽을
 * 번갈아 놓고, 가지마다 바깥으로 나가다 칼끝 쪽으로 휘어 뾰족하게 끝납니다. branches가 없으면 빈 배열입니다.
 */
export function branchOutlines(art: SwordArt): Point[][] {
  if (!art.blade.branches) return [];
  const perSide = Math.min(4, Math.max(1, Math.round(art.blade.branches)));
  const total = perSide * 2;
  const from = 0.3;
  const to = Math.min(0.84, bladeTipStart(art) - 0.06);
  const width = art.blade.width;
  const reach = width * BRANCH_REACH;
  const steps = 10;
  return Array.from({ length: total }, (_, index) => {
    const t = from + ((to - from) * index) / Math.max(1, total - 1);
    // 짝수 번째는 등 쪽(-x), 홀수 번째는 날 쪽(+x)으로 뻗습니다.
    const spineSide = index % 2 === 0;
    const sign = spineSide ? -1 : 1;
    // 뿌리는 칼날 안쪽에서 시작해 칼날과 이어져 보이게 합니다.
    const root = bladePoint(art, t, spineSide ? 0.25 : 0.75);
    // 비스듬히 위로 뻗다가 끝만 살짝 칼끝 쪽으로 세웁니다. root→control→tip 세 점이 2차 베지어 곡선을 이룹니다.
    const control = { x: root.x + sign * (bladeWidthAt(art, t) / 2 + reach * 0.55), y: root.y - reach * 0.45 };
    const tip = { x: root.x + sign * (bladeWidthAt(art, t) / 2 + reach * 0.7), y: root.y - reach * 1.25 };
    const thickness = width * 0.55;
    const lower: Point[] = [];
    const upper: Point[] = [];
    for (let i = 0; i <= steps; i += 1) {
      const u = i / steps;
      // 2차 베지어 곡선 위의 점입니다(공식: (1-u)²·시작 + 2(1-u)u·조절점 + u²·끝).
      const point = {
        x: (1 - u) ** 2 * root.x + 2 * (1 - u) * u * control.x + u * u * tip.x,
        y: (1 - u) ** 2 * root.y + 2 * (1 - u) * u * control.y + u * u * tip.y,
      };
      // 곡선의 접선에 수직인 방향으로 두께를 줍니다. 끝으로 갈수록 가늘어집니다.
      const dx = 2 * (1 - u) * (control.x - root.x) + 2 * u * (tip.x - control.x);
      const dy = 2 * (1 - u) * (control.y - root.y) + 2 * u * (tip.y - control.y);
      // 접선의 길이로 나눠 방향만 남깁니다. 0이면 나눌 수 없어 1로 둡니다.
      const size = Math.hypot(dx, dy) || 1;
      const half = (thickness / 2) * (1 - u) ** 0.85;
      lower.push({ x: point.x - (dy / size) * half, y: point.y + (dx / size) * half });
      upper.push({ x: point.x + (dy / size) * half, y: point.y - (dx / size) * half });
    }
    return [...lower, ...upper.reverse()];
  });
}

// 도검을 비스듬히(45도) 눕혀 그립니다. 정사각 칸에 긴 칼이 가장 크게 들어가는 각도입니다.
export const ROTATION_DEG = 45;

/**
 * 사각 범위를 회전시킨 뒤, 그 결과를 다시 감싸는 사각 범위를 구합니다.
 */
function rotatedBounds(bounds: Bounds, deg = ROTATION_DEG): Bounds {
  // 각도를 라디안으로 바꿉니다(삼각함수는 라디안을 받습니다).
  const rad = (deg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const corners: Point[] = [
    { x: bounds.minX, y: bounds.minY },
    { x: bounds.maxX, y: bounds.minY },
    { x: bounds.minX, y: bounds.maxY },
    { x: bounds.maxX, y: bounds.maxY },
  ];
  // 네 꼭짓점을 회전시킵니다(회전 행렬 공식).
  const rotated = corners.map((p) => ({ x: p.x * cos - p.y * sin, y: p.x * sin + p.y * cos }));
  return {
    minX: Math.min(...rotated.map((p) => p.x)),
    maxX: Math.max(...rotated.map((p) => p.x)),
    minY: Math.min(...rotated.map((p) => p.y)),
    maxY: Math.max(...rotated.map((p) => p.y)),
  };
}

/**
 * 정사각 viewBox를 만듭니다.
 * - fit: 칼마다 꽉 차게
 * - catalog: 모든 칼을 같은 축척으로 그려 길이 차이가 보이게
 */
export function squareViewBox(art: SwordArt, frame: 'fit' | 'catalog', padding = 0.08): string {
  const b = rotatedBounds(localBounds(art));
  // 범위의 가운데를 정사각형의 가운데로 삼습니다.
  const cx = (b.minX + b.maxX) / 2;
  const cy = (b.minY + b.maxY) / 2;
  const fitSide = Math.max(b.maxX - b.minX, b.maxY - b.minY);
  // catalog는 기준 크기보다 작은 칼도 기준 크기 칸에 그려, 짧은 칼이 짧아 보입니다. padding은 가장자리 여백입니다.
  const side = (frame === 'catalog' ? Math.max(fitSide, CATALOG_SIDE) : fitSide) * (1 + padding * 2);
  return `${(cx - side / 2).toFixed(1)} ${(cy - side / 2).toFixed(1)} ${side.toFixed(1)} ${side.toFixed(1)}`;
}

// 확대 보기의 구도 이름입니다.
export type ReliefFocus = 'full' | 'hilt' | 'tip' | 'guard' | 'mid' | 'sleeve';

/**
 * 상세 갤러리의 확대 보기용 정사각 viewBox를 만듭니다.
 * - hilt: 칼날 밑동부터 손잡이 끝까지
 * - tip: 칼끝 쪽 3할(짧은 칼은 칼날 너비의 7배 이상)
 * - guard: 코등이와 그 앞뒤
 * - mid: 칼날 가운데
 * - sleeve: 칼날 밑동의 덧쇠(덧쇠가 없으면 코등이 쪽 밑동)
 */
export function focusViewBox(art: SwordArt, focus: ReliefFocus): string {
  if (focus === 'full') return squareViewBox(art, 'fit');
  const full = localBounds(art);
  const { length, width } = art.blade;
  const sleeve = art.blade.sleeve ? art.blade.sleeve.length : 0;
  const guardHalf = Math.max(art.guard.width / 2, width * 1.5, 30);
  const midHalf = Math.min(Math.max(length * 0.14, width * 3.5), length * 0.3);
  const midX = bladeCenterX(art, 0.5);
  // 구도마다 보여 줄 영역입니다. Exclude는 유니온에서 'full'만 뺀 타입입니다.
  const regions: Record<Exclude<ReliefFocus, 'full'>, Bounds> = {
    hilt: { ...full, minY: -Math.max(width * 2.5, sleeve + width) },
    tip: { ...full, maxY: -length + Math.max(length * 0.3, width * 7) },
    guard: {
      minX: -guardHalf,
      maxX: guardHalf,
      minY: -Math.max(width * 1.2, guardHalf * 0.5),
      maxY: guardThickness(art) + Math.max(width * 1.2, guardHalf * 0.5),
    },
    mid: {
      minX: midX - midHalf / 2,
      maxX: midX + midHalf / 2,
      minY: -length / 2 - midHalf,
      maxY: -length / 2 + midHalf,
    },
    sleeve: {
      minX: -width * 2,
      maxX: width * 2,
      minY: -(Math.max(sleeve, width * 3) + width),
      maxY: width,
    },
  };
  // 영역을 회전시켜 가운데와 한 변 길이를 구합니다(여백 16%).
  const square = (bounds: Bounds) => {
    const b = rotatedBounds(bounds);
    return {
      cx: (b.minX + b.maxX) / 2,
      cy: (b.minY + b.maxY) / 2,
      side: Math.max(b.maxX - b.minX, b.maxY - b.minY) * 1.16,
    };
  };
  const region = regions[focus];
  let view = square(region);
  // 짧고 넓은 칼(친퀘데아 등)은 칼날 너비로 잡은 영역이 그림 전체보다 커질 수 있어, 그때만 그림 범위 안으로 자릅니다.
  if (view.side > square(full).side) {
    view = square({
      minX: Math.max(region.minX, full.minX),
      maxX: Math.min(region.maxX, full.maxX),
      minY: Math.max(region.minY, full.minY),
      maxY: Math.min(region.maxY, full.maxY),
    });
  }
  const { cx, cy, side } = view;
  return `${(cx - side / 2).toFixed(1)} ${(cy - side / 2).toFixed(1)} ${side.toFixed(1)} ${side.toFixed(1)}`;
}

/**
 * 카탈로그 축척입니다. 전체 길이 약 1.5m인 칼이 꽉 차는 크기입니다.
 */
export const CATALOG_SIDE = 1120;
