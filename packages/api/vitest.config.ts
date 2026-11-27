import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // 브라우저처럼 XMLHttpRequest가 있는 jsdom에서 돌려 axios가 XHR로 요청하게 합니다(MSW가 가로챔).
    environment: 'jsdom',
    // pnpm test:coverage(CI). 하한은 2026-11-27에 잰 값보다 조금 낮게 두어, 테스트가 줄면 실패합니다.
    coverage: {
      provider: 'v8',
      include: ['src/**'],
      exclude: ['src/**/*.test.*', 'src/type-checks.ts'],
      reporter: ['text-summary', 'json-summary'],
      thresholds: { statements: 90, branches: 80, functions: 80, lines: 90 },
    },
  },
});
