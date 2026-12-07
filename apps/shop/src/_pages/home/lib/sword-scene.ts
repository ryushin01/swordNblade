// 그릴 모델의 타입입니다.
import type { SwordMesh } from './mesh';

/**
 * 첫 화면 3D 무대입니다: 검은 공간에 떠서 천천히 도는 검, 바닥에 비친 그림자 상, 바닥의 가는 고리 선.
 * 외부 라이브러리 없이 WebGL 1로 그립니다(번들 크기 예산 때문에 three.js 대신 이 작은 렌더러를 씁니다).
 * 금속은 화면에 없는 '스튜디오 조명판'을 수식으로 비춘 반사로 표현합니다.
 *
 * 이 인터페이스는 무대를 만든 뒤 바깥(React 컴포넌트)에서 무대를 조작하는 리모컨입니다.
 */
export interface SwordScene {
  // 확대 단계(1이 기본)를 바꿉니다. 0.7~1.6 사이로 맞춥니다.
  setZoom(zoom: number): void;
  // 가로로 돌립니다(라디안). 버튼·키보드용입니다.
  rotateBy(radians: number): void;
  // 자동 회전을 켜고 끕니다.
  setAutoRotate(on: boolean): void;
  // 무대를 닫고 자원을 돌려줍니다.
  dispose(): void;
}

// 무대를 만들 때 주는 설정입니다.
export interface SwordSceneOptions {
  // 동작 줄이기: 자동 회전·떠오르기·관성을 끕니다.
  reducedMotion: boolean;
  // 처음부터 자동으로 돌릴지입니다.
  autoRotate: boolean;
  // 첫 끌기에서 한 번 부릅니다('끌어서 돌리기' 안내를 감추는 데 씀).
  onFirstDrag?: () => void;
}

// 바닥의 높이입니다. 검의 반사 상을 이 높이 기준으로 뒤집습니다.
const FLOOR_Y = -1.05;

// 모델의 꼭짓점 셰이더(GLSL)입니다. 셰이더는 그래픽 카드에서 도는 작은 프로그램으로, 꼭짓점마다 화면 위의 위치를 계산합니다.
// uMirror가 켜지면 바닥을 기준으로 위아래를 뒤집어 "바닥에 비친 상"을 그립니다.
const MODEL_VS = `
attribute vec3 aPosition;
attribute vec3 aNormal;
attribute vec3 aColor;
attribute vec2 aMaterial;
attribute vec2 aUv;
uniform mat4 uModel;
uniform mat4 uViewProjection;
uniform float uMirror;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vColor;
varying vec2 vMaterial;
varying vec2 vUv;
varying float vMirror;
void main() {
  vMirror = uMirror;
  vec4 world = uModel * vec4(aPosition, 1.0);
  vec3 normal = mat3(uModel) * aNormal;
  if (uMirror > 0.5) {
    world.y = 2.0 * ${FLOOR_Y.toFixed(2)} - world.y;
    normal.y = -normal.y;
  }
  vWorld = world.xyz;
  vNormal = normal;
  vColor = aColor;
  vMaterial = aMaterial;
  vUv = aUv;
  gl_Position = uViewProjection * world;
}`;

// 모델의 조각 셰이더입니다. 화면의 점(픽셀)마다 색을 계산합니다. 금속 반사·빛·그림(텍스처)을 여기서 섞습니다.
const MODEL_FS = `
precision mediump float;
uniform vec3 uEye;
uniform sampler2D uBase;
uniform sampler2D uMetalRough;
uniform float uHasBase;
uniform float uHasMetalRough;
varying vec2 vUv;
varying float vMirror;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vColor;
varying vec2 vMaterial;

// 화면 밖 스튜디오: 카메라 뒤 세로 조명판 두 장(검이 돌면 칼날 위를 훑고 지나감), 위쪽 조명, 어두운 바닥.
// 조명판 가장자리에는 엷은 무지개빛(박막 간섭 흉내)을 둡니다.
vec3 env(vec3 d) {
  float front = smoothstep(-0.1, 0.4, d.z);
  float panelA = smoothstep(0.16, 0.04, abs(d.x + 0.38)) * front;
  float panelB = smoothstep(0.1, 0.02, abs(d.x - 0.3)) * front;
  float top = smoothstep(0.5, 0.95, d.y) * 0.9;
  float rim = smoothstep(0.1, 0.0, abs(abs(d.x) - 0.85)) * smoothstep(-0.3, 0.3, d.y) * 0.8;
  float sky = 0.05 + 0.1 * clamp(d.y, 0.0, 1.0);
  vec3 tint = 0.5 + 0.5 * cos(6.2831 * (d.y * 0.9 + d.x * 1.7 + vec3(0.0, 0.33, 0.67)));
  vec3 iridescent = mix(vec3(1.0), tint, 0.6);
  return vec3(sky) + vec3(1.3) * panelA + iridescent * panelB * 1.4 + vec3(top) + iridescent * rim;
}

void main() {
  vec3 n = normalize(vNormal);
  vec3 v = normalize(uEye - vWorld);
  if (dot(n, v) < 0.0) n = -n;
  vec3 r = reflect(-v, n);
  float metal = vMaterial.x;
  float rough = vMaterial.y;
  // 모델 그림이 있으면 바탕색(sRGB→선형)과 금속성(파랑)·거칠기(초록)를 그림에서 읽습니다.
  vec3 base = vColor;
  if (uHasBase > 0.5) base *= pow(texture2D(uBase, vUv).rgb, vec3(2.2));
  if (uHasMetalRough > 0.5) {
    vec3 mr = texture2D(uMetalRough, vUv).rgb;
    rough *= mr.g;
    metal *= mr.b;
  }
  vec3 keyDir = normalize(vec3(0.5, 0.9, 0.6));
  float diffuse = max(dot(n, keyDir), 0.0) * 0.8 + 0.12;
  float spec = pow(max(dot(n, normalize(keyDir + v)), 0.0), mix(160.0, 12.0, rough)) * (1.0 - rough);
  float fresnel = pow(1.0 - max(dot(n, v), 0.0), 4.0);
  // 평평한 면도 길이 방향으로 빛이 흐르게(무지개빛은 강철에만). 높이와 면 방향에 따라 반사 세기와 무지개빛을 조금씩 바꿉니다.
  float sheen = 0.5 + 0.5 * sin(vWorld.y * 2.6 + dot(n, vec3(2.4, 0.0, 1.2)) * 3.0);
  vec3 film = 0.5 + 0.5 * cos(6.2831 * (vWorld.y * 0.35 + dot(n, vec3(0.8, 0.3, 0.5)) + vec3(0.0, 0.33, 0.67)));
  vec3 reflection = (env(r) + 0.1) * mix(0.55, 1.5, sheen) * mix(vec3(1.0), film, 0.25 * metal * step(0.7, base.b)) * mix(1.0, 0.4, rough);
  vec3 color = mix(base * diffuse, base * reflection, metal);
  color += vec3(spec) + fresnel * 0.25 * env(r);
  if (vMirror > 0.5) {
    float depth = clamp((${FLOOR_Y.toFixed(2)} - vWorld.y) / 1.1, 0.0, 1.0);
    color *= 0.22 * (1.0 - depth) * (1.0 - depth);
  }
  gl_FragColor = vec4(pow(color, vec3(1.0 / 2.2)), 1.0);
}`;

// 바닥 고리 선의 꼭짓점 셰이더입니다. 중심에서 멀수록 흐려지게 할 값을 넘깁니다.
const LINE_VS = `
attribute vec3 aPosition;
uniform mat4 uViewProjection;
varying float vFade;
void main() {
  vFade = clamp(1.0 - length(aPosition.xz) / 9.0, 0.0, 1.0);
  gl_Position = uViewProjection * vec4(aPosition, 1.0);
}`;

// 바닥 고리 선의 조각 셰이더입니다. 흰 선을 거리에 따라 흐리게 칠합니다.
const LINE_FS = `
precision mediump float;
uniform float uAlpha;
varying float vFade;
void main() {
  gl_FragColor = vec4(vec3(0.9), uAlpha * (0.25 + 0.75 * vFade));
}`;

/**
 * 꼭짓점·조각 셰이더 글자를 그래픽 카드용 프로그램으로 만듭니다(컴파일 → 연결). 실패하면 이유와 함께 오류를 던집니다.
 */
function compile(gl: WebGLRenderingContext, vertex: string, fragment: string): WebGLProgram {
  // 프로그램은 셰이더 두 개를 묶은 단위입니다.
  const program = gl.createProgram();
  // 두 셰이더를 같은 절차로 처리합니다.
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) throw new Error('셰이더를 만들지 못했습니다.');
    // 글자를 넣고 컴파일합니다.
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    // 컴파일에 실패했으면 그래픽 카드가 알려 준 이유를 오류로 던집니다.
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      throw new Error(gl.getShaderInfoLog(shader) ?? '셰이더 오류');
    gl.attachShader(program, shader);
  }
  // 두 셰이더를 하나의 프로그램으로 잇습니다.
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? '링크 오류');
  return program;
}

/**
 * 숫자 배열을 그래픽 카드의 메모리(버퍼)에 올립니다. STATIC_DRAW는 "한 번 올리고 바꾸지 않음"이라는 뜻입니다.
 */
function buffer(gl: WebGLRenderingContext, data: Float32Array): WebGLBuffer {
  const id = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, id);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  return id;
}

/**
 * 아래 행렬 함수들은 결과를 새 배열로 돌려주지 않고, 받은 배열(out)에 써 넣습니다.
 * 그리기는 1초에 60번 일어나는데, 그때마다 배열을 새로 만들면 쓰레기 수집(GC)이 자주 돌아 저사양 기기에서 화면이 끊깁니다.
 * 그래서 필요한 배열을 처음에 한 번만 만들어 두고 매 프레임 다시 씁니다.
 */

/** 4×4 행렬을 담는 빈 배열을 만듭니다(열 우선, 숫자 16개). */
const mat4 = () => new Float32Array(16);

/**
 * 4×4 행렬 곱 a·b를 out에 씁니다(열 우선 배열). 변환 두 개를 이어 붙입니다.
 * out은 a·b와 다른 배열이어야 합니다(계산하는 동안 읽는 값이 덮어써지지 않게).
 */
function multiply(a: Float32Array, b: Float32Array, out: Float32Array): Float32Array {
  for (let col = 0; col < 4; col++)
    for (let row = 0; row < 4; row++) {
      let sum = 0;
      for (let k = 0; k < 4; k++) sum += a[k * 4 + row]! * b[col * 4 + k]!;
      out[col * 4 + row] = sum;
    }
  return out;
}

/**
 * 원근 투영 행렬을 out에 씁니다. 먼 것은 작게, 가까운 것은 크게 보이게 합니다. fovY는 세로 시야각, aspect는 가로세로 비율입니다.
 */
function perspective(fovY: number, aspect: number, near: number, far: number, out: Float32Array): Float32Array {
  const f = 1 / Math.tan(fovY / 2);
  const nf = 1 / (near - far);
  // 값이 들어가지 않는 자리는 0으로 채웁니다(앞 프레임의 값이 남지 않게).
  out.fill(0);
  out[0] = f / aspect;
  out[5] = f;
  out[10] = (far + near) * nf;
  out[11] = -1;
  out[14] = 2 * far * near * nf;
  return out;
}

/**
 * 카메라(eye)가 target을 바라보는 뷰 행렬을 out에 씁니다. 세상을 카메라 기준 좌표로 옮기는 변환입니다.
 * 벡터를 배열로 만들지 않고 숫자 변수로 계산해 프레임마다 생기는 작은 배열도 없앱니다.
 */
function lookAt(
  eyeX: number,
  eyeY: number,
  eyeZ: number,
  targetX: number,
  targetY: number,
  targetZ: number,
  out: Float32Array,
): Float32Array {
  // z축: target에서 카메라로 향하는 방향입니다(길이 1로 맞춤). 길이가 0이면 1로 나눠 NaN을 피합니다.
  let zx = eyeX - targetX;
  let zy = eyeY - targetY;
  let zz = eyeZ - targetZ;
  const zLength = Math.hypot(zx, zy, zz) || 1;
  zx /= zLength;
  zy /= zLength;
  zz /= zLength;
  // x축: 위쪽(0, 1, 0)과 z축에 모두 수직인 방향입니다.
  let xx = zz;
  let xz = -zx;
  const xLength = Math.hypot(xx, 0, xz) || 1;
  xx /= xLength;
  xz /= xLength;
  // y축: z축과 x축에 수직인 방향입니다(외적). x축의 y 성분은 0입니다.
  const yx = zy * xz;
  const yy = zz * xx - zx * xz;
  const yz = -zy * xx;
  out[0] = xx;
  out[1] = yx;
  out[2] = zx;
  out[3] = 0;
  out[4] = 0;
  out[5] = yy;
  out[6] = zy;
  out[7] = 0;
  out[8] = xz;
  out[9] = yz;
  out[10] = zz;
  out[11] = 0;
  // 마지막 열은 카메라 위치를 각 축에 비춘 값(내적)의 반대입니다.
  out[12] = -(xx * eyeX + xz * eyeZ);
  out[13] = -(yx * eyeX + yy * eyeY + yz * eyeZ);
  out[14] = -(zx * eyeX + zy * eyeY + zz * eyeZ);
  out[15] = 1;
  return out;
}

// 모델 행렬을 만들 때 쓰는 임시 배열입니다. 한 번만 만들어 다시 씁니다(그리기는 한 번에 하나씩 차례로 일어남).
const rotationY = mat4();
const rotationX = mat4();
const rotationZ = mat4();
const rotationXY = mat4();

/** 단위 행렬(아무 변환도 하지 않는 행렬)로 되돌립니다. */
function identity(out: Float32Array): Float32Array {
  out.fill(0);
  out[0] = out[5] = out[10] = out[15] = 1;
  return out;
}

/**
 * 검의 자세를 정하는 모델 행렬을 out에 씁니다: 세로축 회전(yaw) → 앞뒤 기울기(pitch) → 옆 기울기(tilt)와 높이(lift) 순서입니다.
 */
function modelMatrix(yaw: number, pitch: number, tilt: number, lift: number, out: Float32Array): Float32Array {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);
  // 세로축(y) 회전입니다.
  identity(rotationY);
  rotationY[0] = cy;
  rotationY[2] = -sy;
  rotationY[8] = sy;
  rotationY[10] = cy;
  // 가로축(x) 회전입니다.
  identity(rotationX);
  rotationX[5] = cp;
  rotationX[6] = sp;
  rotationX[9] = -sp;
  rotationX[10] = cp;
  // 앞뒤축(z) 회전과 위아래 이동입니다.
  identity(rotationZ);
  rotationZ[0] = ct;
  rotationZ[1] = st;
  rotationZ[4] = -st;
  rotationZ[5] = ct;
  rotationZ[13] = lift;
  return multiply(rotationZ, multiply(rotationX, rotationY, rotationXY), out);
}

/**
 * 바닥의 고리 선(가까운 작은 고리, 중간 고리, 먼 큰 고리)을 만듭니다. 가장 큰 고리는 점선입니다.
 */
function floorRings(): Float32Array {
  const points: number[] = [];
  // 원을 짧은 선분 여러 개로 그립니다.
  const ring = (radius: number, segments: number, dashed: boolean) => {
    for (let i = 0; i < segments; i++) {
      // 점선이면 선분을 하나 걸러 하나씩 건너뜁니다.
      if (dashed && i % 2 === 1) continue;
      // 선분의 시작 각도와 끝 각도입니다.
      const a = (i / segments) * Math.PI * 2;
      const b = ((i + 1) / segments) * Math.PI * 2;
      // 선분의 두 끝점(x, y, z)을 넣습니다.
      points.push(
        Math.cos(a) * radius,
        FLOOR_Y,
        Math.sin(a) * radius,
        Math.cos(b) * radius,
        FLOOR_Y,
        Math.sin(b) * radius,
      );
    }
  };
  ring(0.6, 96, false);
  ring(4.2, 200, false);
  ring(7.5, 360, true);
  return new Float32Array(points);
}

/**
 * 캔버스에 3D 무대를 엽니다. 그리기 반복·끌기·보일 때만 그리기를 스스로 관리하고, 조작용 리모컨(SwordScene)을 돌려줍니다.
 * React 바깥의 "명령형" 코드입니다. React는 이 함수를 effect에서 부르고, 끝낼 때 dispose()를 부릅니다.
 */
export function createSwordScene(canvas: HTMLCanvasElement, mesh: SwordMesh, options: SwordSceneOptions): SwordScene {
  // WebGL 그리기 도구를 얻습니다. low-power: 노트북에서 내장 그래픽을 써 배터리를 아낍니다.
  const gl = canvas.getContext('webgl', { antialias: true, alpha: false, powerPreference: 'low-power' });
  // WebGL을 못 쓰는 환경이면 오류로 알립니다(화면은 대체 안내를 보여 줌).
  if (!gl) throw new Error('WebGL을 쓸 수 없습니다.');

  // 모델용·선용 셰이더 프로그램을 만듭니다.
  const model = compile(gl, MODEL_VS, MODEL_FS);
  const line = compile(gl, LINE_VS, LINE_FS);
  // 꼭짓점 자료 네 가지(위치·법선·색·재질)를 [셰이더의 변수 이름, 자료, 묶음 크기]로 적습니다.
  const attributes = [
    ['aPosition', mesh.positions, 3],
    ['aNormal', mesh.normals, 3],
    ['aColor', mesh.colors, 3],
    ['aMaterial', mesh.materials, 2],
  ] as const;
  // 자료마다 그래픽 카드에 올리고, 셰이더 변수의 위치를 찾아 둡니다.
  const modelBuffers = attributes.map(([name, data, size]) => ({
    location: gl.getAttribLocation(model, name),
    id: buffer(gl, data),
    size,
  }));
  // 텍스처 좌표(없으면 0으로 채운 배열)와 그림입니다. 그림이 없으면 재질 색만 씁니다.
  const uvLocation = gl.getAttribLocation(model, 'aUv');
  const uvBuffer = buffer(gl, mesh.uvs ?? new Float32Array((mesh.positions.length / 3) * 2));
  // 그림을 그래픽 카드의 텍스처로 올립니다. unit은 텍스처를 꽂는 자리 번호입니다.
  const makeTexture = (image: ImageBitmap | undefined, unit: number) => {
    if (!image) return null;
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
    // 가로·세로가 2의 거듭제곱(512, 1024…)일 때만 밉맵(작게 줄여 둔 사본)과 반복을 쓸 수 있습니다(WebGL 1의 제약). 비트 연산으로 확인합니다.
    const powerOfTwo = (n: number) => (n & (n - 1)) === 0;
    const mips = powerOfTwo(image.width) && powerOfTwo(image.height);
    if (mips) gl.generateMipmap(gl.TEXTURE_2D);
    const wrap = mips ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    // 멀리서 작게 보일 때와 가까이서 크게 보일 때의 보간 방식입니다.
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return texture;
  };
  // 텍스처 좌표와 그림이 모두 있을 때만 그림을 씁니다.
  const hasBase = Boolean(mesh.uvs && mesh.textures?.baseColor);
  const hasMetalRough = Boolean(mesh.uvs && mesh.textures?.metalRough);
  const baseTexture = hasBase ? makeTexture(mesh.textures?.baseColor, 0) : null;
  const metalRoughTexture = hasMetalRough ? makeTexture(mesh.textures?.metalRough, 1) : null;
  // 그릴 꼭짓점 수입니다.
  const vertexCount = mesh.positions.length / 3;
  // 바닥 고리 선을 만들어 올립니다.
  const rings = floorRings();
  const ringBuffer = buffer(gl, rings);
  // 셰이더에 값을 넘길 변수(uniform)들의 위치를 미리 찾아 둡니다. 매 프레임 찾지 않으려는 것입니다.
  const uniforms = {
    model: gl.getUniformLocation(model, 'uModel'),
    viewProjection: gl.getUniformLocation(model, 'uViewProjection'),
    eye: gl.getUniformLocation(model, 'uEye'),
    mirror: gl.getUniformLocation(model, 'uMirror'),
    base: gl.getUniformLocation(model, 'uBase'),
    metalRough: gl.getUniformLocation(model, 'uMetalRough'),
    hasBase: gl.getUniformLocation(model, 'uHasBase'),
    hasMetalRough: gl.getUniformLocation(model, 'uHasMetalRough'),
    lineViewProjection: gl.getUniformLocation(line, 'uViewProjection'),
    lineAlpha: gl.getUniformLocation(line, 'uAlpha'),
  };
  const linePosition = gl.getAttribLocation(line, 'aPosition');

  // 무대의 상태입니다. React state가 아니라 보통 객체라, 1초에 60번 바뀌어도 React가 다시 그리지 않습니다.
  const state = {
    // 가로 회전 각도(yaw)와 세로 기울기(pitch), 놓은 뒤에도 도는 속도(관성)입니다.
    yaw: 0.6,
    pitch: 0,
    yawVelocity: 0,
    // 지금 확대 배율과 목표 배율입니다. 지금 값이 목표를 부드럽게 따라갑니다.
    zoom: 1,
    targetZoom: 1,
    // 자동 회전 여부입니다. 동작 줄이기가 켜져 있으면 늘 꺼 둡니다.
    autoRotate: options.autoRotate && !options.reducedMotion,
    // 끄는 중인지, 한 번이라도 끌었는지, 마지막 포인터 위치입니다.
    dragging: false,
    dragged: false,
    lastX: 0,
    lastY: 0,
    // 화면에 보이는지, 예약한 프레임 번호, 시작 시각과 직전 프레임 시각입니다.
    visible: true,
    frame: 0,
    start: performance.now(),
    last: performance.now(),
  };

  // 캔버스의 그리기 해상도를 화면 크기에 맞춥니다. 고해상도 화면은 최대 2배까지만 써서 부담을 줄입니다.
  const resize = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
  };

  // 매 프레임 다시 쓰는 행렬 배열입니다. 장면을 만들 때 한 번만 만듭니다.
  const matrices = { projection: mat4(), view: mat4(), viewProjection: mat4(), model: mat4() };
  // 한 프레임을 그립니다. now는 브라우저가 주는 현재 시각(ms)입니다.
  const draw = (now: number) => {
    // 직전 프레임과의 시간 차(초)입니다. 탭이 멈췄다 돌아왔을 때 크게 튀지 않게 0.05초로 막습니다.
    const dt = Math.min((now - state.last) / 1000, 0.05);
    state.last = now;
    // 끌고 있지 않을 때: 자동 회전과 관성을 적용하고, 속도와 기울기를 서서히 줄입니다. 시간 차(dt)를 곱해 화면 주사율과 상관없이 같은 속도로 움직입니다.
    if (!state.dragging) {
      if (state.autoRotate) state.yaw += dt * 0.35;
      state.yaw += state.yawVelocity * dt;
      state.yawVelocity *= options.reducedMotion ? 0 : Math.pow(0.04, dt);
      state.pitch *= Math.pow(0.2, dt);
    }
    // 확대 배율을 목표 쪽으로 조금씩 옮깁니다(동작 줄이기면 한 번에).
    state.zoom += (state.targetZoom - state.zoom) * (options.reducedMotion ? 1 : Math.min(1, dt * 8));
    // 크기를 맞추고 화면을 지웁니다. DEPTH_TEST는 앞의 것이 뒤의 것을 가리게 합니다.
    resize();
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0.02, 0.02, 0.02, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);

    // 가로세로 비율입니다.
    const aspect = canvas.width / canvas.height;
    // 세로 화면에서는 뒤로 물러나 검 전체가 들어오게 합니다. 확대하면 가까이 갑니다.
    const distance = 5.4 / Math.min(1, aspect * 1.8) / state.zoom;
    // 원근 투영 행렬과, 살짝 위에서 내려다보는 카메라의 뷰 행렬을 곱해 "보는 방식"을 하나로 만듭니다.
    // 결과는 미리 만들어 둔 배열(matrices)에 써 넣습니다.
    perspective(0.6, aspect, 0.1, 60, matrices.projection);
    lookAt(0, distance * 0.22, distance, 0, -0.2, 0, matrices.view);
    const viewProjection = multiply(matrices.projection, matrices.view, matrices.viewProjection);
    const time = (now - state.start) / 1000;
    // 검이 위아래로 천천히 떠오르내리는 높이입니다(동작 줄이기면 0).
    const lift = options.reducedMotion ? 0 : Math.sin(time * 1.1) * 0.05;
    // 검의 회전·기울기·높이 행렬입니다.
    const matrix = modelMatrix(state.yaw, state.pitch, -0.12, lift, matrices.model);

    // 모델을 그립니다. 꼭짓점 자료를 셰이더 변수에 연결합니다.
    gl.useProgram(model);
    for (const { location, id, size } of modelBuffers) {
      gl.bindBuffer(gl.ARRAY_BUFFER, id);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, uvBuffer);
    gl.enableVertexAttribArray(uvLocation);
    gl.vertexAttribPointer(uvLocation, 2, gl.FLOAT, false, 0, 0);
    // 그림(텍스처) 두 장을 자리 0번·1번에 꽂고 셰이더에 알립니다.
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, baseTexture);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, metalRoughTexture);
    gl.uniform1i(uniforms.base, 0);
    gl.uniform1i(uniforms.metalRough, 1);
    gl.uniform1f(uniforms.hasBase, baseTexture ? 1 : 0);
    gl.uniform1f(uniforms.hasMetalRough, metalRoughTexture ? 1 : 0);
    // 모델 행렬·보는 방식·카메라 위치를 셰이더에 넘깁니다.
    gl.uniformMatrix4fv(uniforms.model, false, matrix);
    gl.uniformMatrix4fv(uniforms.viewProjection, false, viewProjection);
    gl.uniform3f(uniforms.eye, 0, distance * 0.22, distance);
    // 먼저 바닥에 비친 상(mirror=1)을 그리고, 그 위에 실제 검(mirror=0)을 그립니다.
    gl.uniform1f(uniforms.mirror, 1);
    gl.drawArrays(gl.TRIANGLES, 0, vertexCount);
    gl.uniform1f(uniforms.mirror, 0);
    gl.drawArrays(gl.TRIANGLES, 0, vertexCount);
    // 연결을 풉니다.
    for (const { location } of modelBuffers) gl.disableVertexAttribArray(location);
    gl.disableVertexAttribArray(uvLocation);

    // 바닥 고리 선을 그립니다. 반투명이라 섞기(BLEND)를 켜고, 깊이 기록은 잠시 끕니다.
    gl.useProgram(line);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.bindBuffer(gl.ARRAY_BUFFER, ringBuffer);
    gl.enableVertexAttribArray(linePosition);
    gl.vertexAttribPointer(linePosition, 3, gl.FLOAT, false, 0, 0);
    gl.uniformMatrix4fv(uniforms.lineViewProjection, false, viewProjection);
    gl.uniform1f(uniforms.lineAlpha, 0.55);
    // 점 두 개씩 선분으로 그립니다.
    gl.drawArrays(gl.LINES, 0, rings.length / 3);
    gl.disableVertexAttribArray(linePosition);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  };

  // 그리기 반복입니다. 보이는 동안에는 다음 프레임을 예약하고, 안 보이면 멈춥니다(frame = 0).
  const loop = (now: number) => {
    draw(now);
    state.frame = state.visible ? requestAnimationFrame(loop) : 0;
  };
  // 멈춰 있었다면 다시 돌리기 시작합니다. 시각을 지금으로 맞춰 멈춘 동안의 시간이 한꺼번에 반영되지 않게 합니다.
  const wake = () => {
    if (!state.frame && state.visible) {
      state.last = performance.now();
      state.frame = requestAnimationFrame(loop);
    }
  };

  // 화면 밖이거나 탭이 가려지면 그리기를 멈춥니다. 보이지 않는 것을 그리느라 배터리를 쓰지 않습니다.
  // IntersectionObserver: 요소가 화면에 들어오고 나가는 것을 알려 주는 브라우저 기능입니다.
  const observer = new IntersectionObserver(([entry]) => {
    state.visible = Boolean(entry?.isIntersecting) && document.visibilityState === 'visible';
    wake();
  });
  observer.observe(canvas);
  // 탭을 바꾸거나 창을 내렸다 올릴 때도 맞춥니다.
  const onVisibility = () => {
    state.visible = document.visibilityState === 'visible';
    wake();
  };
  document.addEventListener('visibilitychange', onVisibility);

  // 끌기 시작: 위치를 기억하고 관성을 멈춥니다. 포인터 이벤트는 마우스·터치·펜을 한 가지 방식으로 다룹니다.
  const onDown = (event: PointerEvent) => {
    state.dragging = true;
    state.lastX = event.clientX;
    state.lastY = event.clientY;
    state.yawVelocity = 0;
    // 포인터를 캔버스에 붙잡아, 캔버스 밖으로 나가도 끌기가 이어지게 합니다.
    canvas.setPointerCapture(event.pointerId);
  };
  // 끄는 중: 움직인 만큼 돌립니다.
  const onMove = (event: PointerEvent) => {
    if (!state.dragging) return;
    const dx = event.clientX - state.lastX;
    const dy = event.clientY - state.lastY;
    state.lastX = event.clientX;
    state.lastY = event.clientY;
    // 가로로 움직인 만큼 yaw를, 세로로 움직인 만큼 pitch를 바꿉니다(pitch는 ±0.6 안에서만).
    state.yaw += dx * 0.01;
    state.pitch = Math.max(-0.6, Math.min(0.6, state.pitch + dy * 0.006));
    // 놓았을 때 이어서 돌 속도(관성)를 기억합니다.
    state.yawVelocity = dx * 0.6;
    // 2px 넘게 움직였으면 "처음 끌었다"고 한 번만 알립니다.
    if (!state.dragged && Math.abs(dx) + Math.abs(dy) > 2) {
      state.dragged = true;
      options.onFirstDrag?.();
    }
  };
  // 끌기 끝: 붙잡았던 포인터를 놓습니다.
  const onUp = (event: PointerEvent) => {
    state.dragging = false;
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
  };
  // 캔버스에 포인터 이벤트를 연결합니다. pointercancel은 전화가 오는 등으로 끌기가 끊겼을 때입니다.
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);

  // 그리기를 시작합니다.
  wake();

  // 바깥에서 쓸 리모컨을 돌려줍니다.
  return {
    setZoom(zoom) {
      // 목표 배율만 바꿉니다. 실제 배율은 그리기 반복이 부드럽게 따라갑니다.
      state.targetZoom = Math.max(0.7, Math.min(1.6, zoom));
    },
    rotateBy(radians) {
      // 동작 줄이기면 각도를 바로 바꾸고, 아니면 속도를 줘서 스르륵 돌게 합니다.
      if (options.reducedMotion) state.yaw += radians;
      else state.yawVelocity += radians * 4;
    },
    setAutoRotate(on) {
      state.autoRotate = on && !options.reducedMotion;
    },
    // 정리: 프레임 예약을 취소하고, 관찰과 이벤트를 모두 풀고, WebGL 자원을 돌려줍니다.
    dispose() {
      cancelAnimationFrame(state.frame);
      state.visible = false;
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      // 브라우저에 "이 WebGL 문맥은 다 썼다"고 알려 메모리를 바로 돌려받습니다(브라우저마다 문맥 수에 한도가 있음).
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
