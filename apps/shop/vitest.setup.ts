// 모든 단위 테스트 전에 실행되는 준비 파일입니다.
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

// toBeInTheDocument 같은 DOM 전용 단언을 expect에 더합니다.
import '@testing-library/jest-dom/vitest';

// 테스트마다 그려 둔 화면을 치워 다음 테스트에 영향이 없게 합니다.
afterEach(() => cleanup());

// Next 라우터 없이 컴포넌트를 렌더하도록 next/navigation을 흉내 냅니다(next-intl Link·router가 씁니다).
vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn(), refresh: vi.fn() }),
  useParams: () => ({}),
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
  redirect: vi.fn(),
}));
