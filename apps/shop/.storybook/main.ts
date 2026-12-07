// Storybook 설정의 타입입니다.
import type { StorybookConfig } from '@storybook/nextjs-vite';

/**
 * 빌드 결과물은 public/storybook에 만들어져 앱과 함께 배포됩니다.
 * public 전체를 staticDirs로 지정하면 빌드 결과물이 다시 복사되므로 지정하지 않습니다.
 */
const config: StorybookConfig = {
  // Next.js용 Storybook을 Vite로 돌립니다.
  framework: '@storybook/nextjs-vite',
  // 스토리 파일을 찾는 규칙입니다(src 아래의 *.stories.ts(x)).
  stories: ['../src/**/*.stories.@(ts|tsx)'],
  // 접근성 검사(a11y)와 스토리 테스트(vitest) 부가 기능입니다.
  addons: ['@storybook/addon-a11y', '@storybook/addon-vitest'],
  // 사용 통계를 보내지 않습니다.
  core: { disableTelemetry: true },
};

export default config;
