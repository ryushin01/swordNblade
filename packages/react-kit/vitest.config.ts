// vitest 설정을 타입과 함께 적게 해 주는 함수입니다.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // 훅은 브라우저에서 동작하므로 가짜 브라우저 환경(jsdom)에서 돌립니다.
    environment: 'jsdom',
    // describe·it·expect·vi를 import 없이 씁니다.
    globals: true,
    // toBeInTheDocument 같은 화면용 단언을 더합니다.
    setupFiles: ['./vitest.setup.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**'],
      exclude: ['src/**/*.test.*', 'src/index.ts'],
      reporter: ['text-summary', 'json-summary'],
      // 작은 훅 모음이라 거의 모든 줄을 테스트합니다.
      thresholds: { statements: 95, branches: 90, functions: 95, lines: 95 },
    },
  },
});
