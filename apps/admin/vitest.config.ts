// 어드민 테스트(Vitest) 설정입니다. 단위·컴포넌트 테스트(unit)와 스토리 테스트(storybook) 두 묶음이 있습니다.
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import react from '@vitejs/plugin-react';
import { playwright } from '@vitest/browser-playwright';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const alias = { '@': fileURLToPath(new URL('./src', import.meta.url)) };

export default defineConfig({
  test: {
    // pnpm test:coverage(CI)는 단위 테스트(unit)만 잽니다. 어드민 화면은 E2E(admin.spec, shared-data.spec)가 맡아
    // 단위 커버리지가 낮습니다. 하한은 2026-11-16에 잰 값보다 조금 낮게 두어 더 줄지 않게 합니다.
    coverage: {
      provider: 'v8',
      include: ['src/**'],
      exclude: ['src/**/*.test.*', 'src/**/*.stories.tsx', 'src/app/**'],
      reporter: ['text-summary', 'json-summary'],
      thresholds: { statements: 9, branches: 14, functions: 8, lines: 9 },
    },
    projects: [
      /** 단위·컴포넌트 테스트 (pnpm test, 커밋 전 검사) */
      {
        plugins: [react()],
        resolve: { alias },
        test: {
          name: 'unit',
          environment: 'jsdom',
          env: { NEXT_PUBLIC_API_MOCKING: 'off' },
          globals: true,
          setupFiles: ['./vitest.setup.ts'],
          include: ['src/**/*.test.{ts,tsx}'],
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
