// 스토리를 테스트로 돌려 주는 Storybook 플러그인입니다.
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
// JSX를 변환하는 React 플러그인입니다.
import react from '@vitejs/plugin-react';
// 스토리 테스트를 실제 브라우저에서 돌리는 도구입니다.
import { playwright } from '@vitest/browser-playwright';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// '@/...' 경로를 src 폴더로 풀어 주는 별칭입니다(tsconfig의 paths와 같게).
const alias = { '@': fileURLToPath(new URL('./src', import.meta.url)) };

export default defineConfig({
  test: {
    // pnpm test:coverage(CI)는 단위 테스트(unit)만 잽니다. 하한은 2026-11-16에 잰 값보다 조금 낮게 둡니다.
    coverage: {
      provider: 'v8',
      include: ['src/**'],
      exclude: ['src/**/*.test.*', 'src/**/*.stories.tsx', 'src/app/**'],
      reporter: ['text-summary', 'json-summary'],
      thresholds: { statements: 51, branches: 48, functions: 45, lines: 51 },
    },
    projects: [
      /** 단위·컴포넌트 테스트 (pnpm test, 커밋 전 검사) */
      {
        plugins: [react()],
        resolve: { alias },
        test: {
          name: 'unit',
          // jsdom: Node 안에서 브라우저를 흉내 내는 환경입니다.
          environment: 'jsdom',
          // 테스트에서는 브라우저 Mock API(서비스 워커)를 켜지 않고 Node용 Mock 서버를 씁니다.
          env: { NEXT_PUBLIC_API_MOCKING: 'off' },
          // describe·it·expect를 import 없이 전역으로 씁니다.
          globals: true,
          setupFiles: ['./vitest.setup.ts'],
          // 테스트 파일을 찾는 규칙입니다.
          include: ['src/**/*.test.{ts,tsx}'],
          // next-intl이 next/navigation을 확장자 없이 불러와 Node가 못 찾으므로 Vite가 풀게 합니다.
          server: { deps: { inline: ['next-intl'] } },
        },
      },
      /**
       * 스토리 테스트 (pnpm test:storybook, CI)
       * 모든 스토리를 실제 브라우저(Chromium)에서 렌더링하고 접근성 검사(axe)를 실행합니다.
       */
      {
        plugins: [storybookTest({ configDir: '.storybook' })],
        resolve: { alias },
        test: {
          name: 'storybook',
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: 'chromium' }],
          },
          setupFiles: ['./.storybook/vitest.setup.ts'],
        },
      },
    ],
  },
});
