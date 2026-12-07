// Vitest 함수를 직접 가져옵니다.
import { afterEach, describe, expect, it, vi } from 'vitest';

// 테스트 대상입니다.
import { reportError, reportMetric } from './index';

// Web Vitals 지표의 타입입니다.
import type { Metric } from 'web-vitals';

// 등급(good·poor 등)만 바꿔 가짜 지표를 만드는 함수입니다.
const metric = (rating: Metric['rating']): Metric => ({
  name: 'LCP',
  value: 4200,
  rating,
  delta: 4200,
  id: 'v1',
  navigationId: 1,
  entries: [],
  navigationType: 'navigate',
});

describe('monitoring', () => {
  // 테스트마다 가짜 함수와 환경 변수를 되돌립니다.
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('DSN이 없으면 나쁜 지표와 오류를 오류 없이 넘긴다', () => {
    // DSN이 없으면 조용히 아무것도 하지 않아야 합니다(오류를 던지지 않음).
    expect(() => reportMetric(metric('poor'))).not.toThrow();
    expect(() => reportError(new Error('x'))).not.toThrow();
  });

  it('개발 모드에서는 지표를 콘솔에 남긴다', () => {
    // 개발 모드로 바꾸고 console.debug를 가짜로 바꿉니다.
    vi.stubEnv('NODE_ENV', 'development');
    const debug = vi.spyOn(console, 'debug').mockImplementation(() => {});
    reportMetric(metric('good'));
    // 지표 이름·값·등급이 찍혔는지 봅니다.
    expect(debug).toHaveBeenCalledWith(expect.stringContaining('LCP 4200.0 (good)'));
  });
});
