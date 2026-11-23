import type { SwordMesh } from './mesh';

/**
 * 첫 화면 3D 무대: 검은 공간에 떠서 천천히 도는 검, 바닥에 비친 그림자 상, 바닥의 가는 고리 선.
 * 외부 라이브러리 없이 WebGL 1로 그립니다(번들 크기 예산 때문에 three.js 대신 이 작은 렌더러를 씁니다).
 * 금속은 화면에 없는 '스튜디오 조명판'을 수식으로 비춘 반사로 표현합니다.
 */
export interface SwordScene {
  /** 확대 단계(1이 기본). 0.7~1.6 사이로 맞춥니다. */
  setZoom(zoom: number): void;
  /** 가로로 돌립니다(라디안). 버튼·키보드용 */
  rotateBy(radians: number): void;
  /** 자동 회전 켜고 끄기 */
  setAutoRotate(on: boolean): void;
  dispose(): void;
}

export interface SwordSceneOptions {
  /** 동작 줄이기: 자동 회전·떠오르기·관성을 끕니다. */
  reducedMotion: boolean;
  autoRotate: boolean;
  /** 첫 끌기에서 한 번 부릅니다('끌어서 돌리기' 안내를 감추는 데 씀). */
  onFirstDrag?: () => void;
}

const FLOOR_Y = -1.05;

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

const LINE_VS = `
attribute vec3 aPosition;
uniform mat4 uViewProjection;
varying float vFade;
void main() {
  vFade = clamp(1.0 - length(aPosition.xz) / 9.0, 0.0, 1.0);
  gl_Position = uViewProjection * vec4(aPosition, 1.0);
}`;

const LINE_FS = `
precision mediump float;
uniform float uAlpha;
varying float vFade;
void main() {
  gl_FragColor = vec4(vec3(0.9), uAlpha * (0.25 + 0.75 * vFade));
}`;

function compile(gl: WebGLRenderingContext, vertex: string, fragment: string): WebGLProgram {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) throw new Error('셰이더를 만들지 못했습니다.');
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      throw new Error(gl.getShaderInfoLog(shader) ?? '셰이더 오류');
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? '링크 오류');
  return program;
}

function buffer(gl: WebGLRenderingContext, data: Float32Array): WebGLBuffer {
  const id = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, id);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  return id;
}

/** 열 우선 4×4 행렬 곱 a·b */
function multiply(a: Float32Array, b: Float32Array): Float32Array {
  const out = new Float32Array(16);
  for (let col = 0; col < 4; col++)
    for (let row = 0; row < 4; row++) {
      let sum = 0;
      for (let k = 0; k < 4; k++) sum += a[k * 4 + row]! * b[col * 4 + k]!;
      out[col * 4 + row] = sum;
    }
  return out;
}

function perspective(fovY: number, aspect: number, near: number, far: number): Float32Array {
  const f = 1 / Math.tan(fovY / 2);
  const nf = 1 / (near - far);
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
}

function lookAt(eye: number[], target: number[]): Float32Array {
  const z = normalize3([eye[0]! - target[0]!, eye[1]! - target[1]!, eye[2]! - target[2]!]);
  const x = normalize3([z[2]!, 0, -z[0]!]);
  const y = [z[1]! * x[2]! - z[2]! * x[1]!, z[2]! * x[0]! - z[0]! * x[2]!, z[0]! * x[1]! - z[1]! * x[0]!];
  const dot = (a: number[], b: number[]) => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
  return new Float32Array([
    x[0]!,
    y[0]!,
    z[0]!,
    0,
    x[1]!,
    y[1]!,
    z[1]!,
    0,
    x[2]!,
    y[2]!,
    z[2]!,
    0,
    -dot(x, eye),
    -dot(y, eye),
    -dot(z, eye),
    1,
  ]);
}

function normalize3(v: number[]): number[] {
  const length = Math.hypot(v[0]!, v[1]!, v[2]!) || 1;
  return v.map((value) => value / length);
}

/** y축으로 yaw, x축으로 pitch 돌리고 z축으로 살짝 기울인 뒤 높이 lift만큼 올린 모델 행렬 */
function modelMatrix(yaw: number, pitch: number, tilt: number, lift: number): Float32Array {
  const [cy, sy, cp, sp, ct, st] = [
    Math.cos(yaw),
    Math.sin(yaw),
    Math.cos(pitch),
    Math.sin(pitch),
    Math.cos(tilt),
    Math.sin(tilt),
  ];
  const ry = new Float32Array([cy, 0, -sy, 0, 0, 1, 0, 0, sy, 0, cy, 0, 0, 0, 0, 1]);
  const rx = new Float32Array([1, 0, 0, 0, 0, cp, sp, 0, 0, -sp, cp, 0, 0, 0, 0, 1]);
  const rz = new Float32Array([ct, st, 0, 0, -st, ct, 0, 0, 0, 0, 1, 0, 0, lift, 0, 1]);
  return multiply(rz, multiply(rx, ry));
}

/** 바닥의 고리 선(가까운 작은 고리와 먼 큰 고리, 큰 고리는 점선) */
function floorRings(): Float32Array {
  const points: number[] = [];
  const ring = (radius: number, segments: number, dashed: boolean) => {
    for (let i = 0; i < segments; i++) {
      if (dashed && i % 2 === 1) continue;
      const a = (i / segments) * Math.PI * 2;
      const b = ((i + 1) / segments) * Math.PI * 2;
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

export function createSwordScene(canvas: HTMLCanvasElement, mesh: SwordMesh, options: SwordSceneOptions): SwordScene {
  const gl = canvas.getContext('webgl', { antialias: true, alpha: false, powerPreference: 'low-power' });
  if (!gl) throw new Error('WebGL을 쓸 수 없습니다.');

  const model = compile(gl, MODEL_VS, MODEL_FS);
  const line = compile(gl, LINE_VS, LINE_FS);
  const attributes = [
    ['aPosition', mesh.positions, 3],
    ['aNormal', mesh.normals, 3],
    ['aColor', mesh.colors, 3],
    ['aMaterial', mesh.materials, 2],
  ] as const;
  const modelBuffers = attributes.map(([name, data, size]) => ({
    location: gl.getAttribLocation(model, name),
    id: buffer(gl, data),
    size,
  }));
  // 텍스처 좌표(없으면 0)와 그림. 그림이 없으면 재질 색만 씁니다.
  const uvLocation = gl.getAttribLocation(model, 'aUv');
  const uvBuffer = buffer(gl, mesh.uvs ?? new Float32Array((mesh.positions.length / 3) * 2));
  const makeTexture = (image: ImageBitmap | undefined, unit: number) => {
    if (!image) return null;
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
    const powerOfTwo = (n: number) => (n & (n - 1)) === 0;
    const mips = powerOfTwo(image.width) && powerOfTwo(image.height);
    if (mips) gl.generateMipmap(gl.TEXTURE_2D);
    const wrap = mips ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return texture;
  };
  const hasBase = Boolean(mesh.uvs && mesh.textures?.baseColor);
  const hasMetalRough = Boolean(mesh.uvs && mesh.textures?.metalRough);
  const baseTexture = hasBase ? makeTexture(mesh.textures?.baseColor, 0) : null;
  const metalRoughTexture = hasMetalRough ? makeTexture(mesh.textures?.metalRough, 1) : null;
  const vertexCount = mesh.positions.length / 3;
  const rings = floorRings();
  const ringBuffer = buffer(gl, rings);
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

  const state = {
    yaw: 0.6,
    pitch: 0,
    yawVelocity: 0,
    zoom: 1,
    targetZoom: 1,
    autoRotate: options.autoRotate && !options.reducedMotion,
    dragging: false,
    dragged: false,
    lastX: 0,
    lastY: 0,
    visible: true,
    frame: 0,
    start: performance.now(),
    last: performance.now(),
  };

  const resize = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
  };

  const draw = (now: number) => {
    const dt = Math.min((now - state.last) / 1000, 0.05);
    state.last = now;
    if (!state.dragging) {
      if (state.autoRotate) state.yaw += dt * 0.35;
      state.yaw += state.yawVelocity * dt;
      state.yawVelocity *= options.reducedMotion ? 0 : Math.pow(0.04, dt);
      state.pitch *= Math.pow(0.2, dt);
    }
    state.zoom += (state.targetZoom - state.zoom) * (options.reducedMotion ? 1 : Math.min(1, dt * 8));
    resize();
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0.02, 0.02, 0.02, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);

    const aspect = canvas.width / canvas.height;
    // 세로 화면에서는 뒤로 물러나 검 전체가 들어오게 합니다.
    const distance = 5.4 / Math.min(1, aspect * 1.8) / state.zoom;
    const eye = [0, distance * 0.22, distance];
    const viewProjection = multiply(perspective(0.6, aspect, 0.1, 60), lookAt(eye, [0, -0.2, 0]));
    const time = (now - state.start) / 1000;
    const lift = options.reducedMotion ? 0 : Math.sin(time * 1.1) * 0.05;
    const matrix = modelMatrix(state.yaw, state.pitch, -0.12, lift);

    gl.useProgram(model);
    for (const { location, id, size } of modelBuffers) {
      gl.bindBuffer(gl.ARRAY_BUFFER, id);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, uvBuffer);
    gl.enableVertexAttribArray(uvLocation);
    gl.vertexAttribPointer(uvLocation, 2, gl.FLOAT, false, 0, 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, baseTexture);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, metalRoughTexture);
    gl.uniform1i(uniforms.base, 0);
    gl.uniform1i(uniforms.metalRough, 1);
    gl.uniform1f(uniforms.hasBase, baseTexture ? 1 : 0);
    gl.uniform1f(uniforms.hasMetalRough, metalRoughTexture ? 1 : 0);
    gl.uniformMatrix4fv(uniforms.model, false, matrix);
    gl.uniformMatrix4fv(uniforms.viewProjection, false, viewProjection);
    gl.uniform3f(uniforms.eye, eye[0]!, eye[1]!, eye[2]!);
    gl.uniform1f(uniforms.mirror, 1);
    gl.drawArrays(gl.TRIANGLES, 0, vertexCount);
    gl.uniform1f(uniforms.mirror, 0);
    gl.drawArrays(gl.TRIANGLES, 0, vertexCount);
    for (const { location } of modelBuffers) gl.disableVertexAttribArray(location);
    gl.disableVertexAttribArray(uvLocation);

    gl.useProgram(line);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.bindBuffer(gl.ARRAY_BUFFER, ringBuffer);
    gl.enableVertexAttribArray(linePosition);
    gl.vertexAttribPointer(linePosition, 3, gl.FLOAT, false, 0, 0);
    gl.uniformMatrix4fv(uniforms.lineViewProjection, false, viewProjection);
    gl.uniform1f(uniforms.lineAlpha, 0.55);
    gl.drawArrays(gl.LINES, 0, rings.length / 3);
    gl.disableVertexAttribArray(linePosition);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  };

  const loop = (now: number) => {
    draw(now);
    state.frame = state.visible ? requestAnimationFrame(loop) : 0;
  };
  const wake = () => {
    if (!state.frame && state.visible) {
      state.last = performance.now();
      state.frame = requestAnimationFrame(loop);
    }
  };

  // 화면 밖이거나 탭이 가려지면 그리기를 멈춥니다.
  const observer = new IntersectionObserver(([entry]) => {
    state.visible = Boolean(entry?.isIntersecting) && document.visibilityState === 'visible';
    wake();
  });
  observer.observe(canvas);
  const onVisibility = () => {
    state.visible = document.visibilityState === 'visible';
    wake();
  };
  document.addEventListener('visibilitychange', onVisibility);

  const onDown = (event: PointerEvent) => {
    state.dragging = true;
    state.lastX = event.clientX;
    state.lastY = event.clientY;
    state.yawVelocity = 0;
    canvas.setPointerCapture(event.pointerId);
  };
  const onMove = (event: PointerEvent) => {
    if (!state.dragging) return;
    const dx = event.clientX - state.lastX;
    const dy = event.clientY - state.lastY;
    state.lastX = event.clientX;
    state.lastY = event.clientY;
    state.yaw += dx * 0.01;
    state.pitch = Math.max(-0.6, Math.min(0.6, state.pitch + dy * 0.006));
    state.yawVelocity = dx * 0.6;
    if (!state.dragged && Math.abs(dx) + Math.abs(dy) > 2) {
      state.dragged = true;
      options.onFirstDrag?.();
    }
  };
  const onUp = (event: PointerEvent) => {
    state.dragging = false;
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
  };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);

  wake();

  return {
    setZoom(zoom) {
      state.targetZoom = Math.max(0.7, Math.min(1.6, zoom));
    },
    rotateBy(radians) {
      if (options.reducedMotion) state.yaw += radians;
      else state.yawVelocity += radians * 4;
    },
    setAutoRotate(on) {
      state.autoRotate = on && !options.reducedMotion;
    },
    dispose() {
      cancelAnimationFrame(state.frame);
      state.visible = false;
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
