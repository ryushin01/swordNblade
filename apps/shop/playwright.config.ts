// Playwright 설정 도우미와 기기 프리셋(화면 크기·User-Agent 묶음)입니다.
import { defineConfig, devices } from '@playwright/test';

/** 배포된 사이트를 검사할 때는 E2E_BASE_URL을 주면 로컬 서버를 띄우지 않습니다. */
const BASE_URL = process.env.E2E_BASE_URL;
// 로컬에서 띄울 쇼핑몰·어드민 서버의 포트입니다.
const PORT = Number(process.env.E2E_PORT ?? 3101);
const ADMIN_PORT = Number(process.env.E2E_ADMIN_PORT ?? 3102);

/**
 * 시각 회귀(pnpm visual, VISUAL=1): *.visual.ts만 돌리고 기준 이미지(e2e/__screenshots__)와 비교합니다.
 * 기준 이미지는 Linux(Playwright 공식 Docker 이미지, CI와 같음)에서만 만들므로 파일 이름에 운영체제를 붙이지 않습니다.
 * 움직임은 멈춥니다: 동작 줄이기(화면 전환·부조 스크롤 연출이 꺼짐) + animations: 'disabled'.
 */
const VISUAL = process.env.VISUAL === '1';

// 검사할 사이트의 주소입니다.
const ORIGIN = BASE_URL ?? `http://localhost:${PORT}`;

/**
 * 첫 화면 인트로를 이미 지나온 상태(입장 쿠키, src/_pages/home/model/intro.ts)로 시작해 `/`에서 바로 검의 회랑을 봅니다.
 * 인트로를 보는 검사는 `test.use({ storageState: NO_INTRO_COOKIE })`처럼 빈 상태로 바꿉니다(e2e/intro.spec.ts).
 */
const ENTERED_STATE = {
  cookies: [
    {
      name: 'snb-intro-entered',
      value: '1',
      domain: new URL(ORIGIN).hostname,
      path: '/',
      expires: -1,
      httpOnly: false,
      secure: ORIGIN.startsWith('https:'),
      sameSite: 'Lax' as const,
    },
  ],
  origins: [],
};

/** 프로덕션 빌드(next start)를 띄워 검사합니다. 먼저 `pnpm build`가 필요합니다. */
export default defineConfig({
  // 테스트 파일이 있는 폴더입니다.
  testDir: './e2e',
  // 테스트를 여러 개 동시에 돌립니다.
  fullyParallel: true,
  // CI에서는 실패하면 한 번 더 시도합니다(가끔 실패하는 테스트 완화).
  retries: process.env.CI ? 1 : 0,
  // CI는 GitHub 주석(github)과 함께, 실패했을 때 올릴 HTML 리포트(차이 이미지 포함)를 남깁니다.
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  // 모든 테스트의 공통 설정: 기준 주소, 실패 시 추적 기록, 한국어 브라우저, 입장 쿠키가 있는 상태.
  use: { baseURL: ORIGIN, trace: 'retain-on-failure', locale: 'ko-KR', storageState: ENTERED_STATE },
  // 기준 이미지 파일의 경로 규칙입니다.
  snapshotPathTemplate: '{testDir}/__screenshots__/{testFileName}/{arg}-{projectName}{ext}',
  // 스크린샷 비교 기준: 애니메이션을 멈추고, 전체의 1%까지 차이를 허용합니다.
  expect: { toHaveScreenshot: { animations: 'disabled', caret: 'hide', maxDiffPixelRatio: 0.01 } },
  // 시각 회귀에서 기준 이미지가 없으면 만들지 않고 실패합니다(만들 때는 --update-snapshots).
  updateSnapshots: VISUAL ? 'none' : 'missing',
  // 프로젝트(기기별 실행 묶음)입니다. 시각 회귀일 때와 보통 E2E일 때가 다릅니다.
  projects: VISUAL
    ? [
        {
          name: 'visual-desktop',
          testMatch: /\.visual\.ts$/,
          use: { ...devices['Desktop Chrome'], reducedMotion: 'reduce' },
        },
        {
          name: 'visual-mobile',
          testMatch: /pages\.visual\.ts$/,
          use: { ...devices['Pixel 7'], reducedMotion: 'reduce' },
        },
      ]
    : [
        { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
        { name: 'mobile', use: { ...devices['Pixel 7'] } },
        // README 화면 촬영(pnpm screenshots). 화면 파일을 덮어쓰므로 SCREENSHOTS=1일 때만 넣습니다.
        ...(process.env.SCREENSHOTS === '1'
          ? [
              {
                name: 'screenshots',
                testMatch: /readme\.screenshots\.ts/,
                // 화면마다 고정 대기와 3D 인트로가 있어 기본 30초로는 부하가 클 때 모자랍니다.
                timeout: 180_000,
                use: { ...devices['Desktop Chrome'] },
              },
            ]
          : []),
      ],
  // 쇼핑몰과 어드민(/admin)을 함께 띄웁니다. 쇼핑몰은 ADMIN_ORIGIN=http://localhost:3102로 빌드해야 합니다.
  webServer: BASE_URL
    ? undefined
    : [
        {
          command: `next start -p ${PORT}`,
          url: `http://localhost:${PORT}`,
          reuseExistingServer: !process.env.CI,
          timeout: 60_000,
        },
        {
          command: `pnpm --dir ../admin exec next start -p ${ADMIN_PORT}`,
          url: `http://localhost:${ADMIN_PORT}/admin`,
          reuseExistingServer: !process.env.CI,
          timeout: 60_000,
        },
      ],
});
