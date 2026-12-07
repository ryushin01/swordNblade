// 모든 단위 테스트 전에 실행되는 준비 파일입니다.
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

import '@testing-library/jest-dom/vitest';

afterEach(() => cleanup());
