// Vitest 함수를 직접 가져옵니다.
import { afterEach, expect, it, vi } from 'vitest';

// Sentry 이벤트에서 테스트가 보는 부분만 적은 타입입니다.
type SentryEvent = { exception?: { values?: { mechanism?: unknown }[] } };
type EventProcessor = (event: SentryEvent) => SentryEvent;

// Sentry 모듈을 통째로 대신할 가짜입니다. vi.mock보다 먼저 준비돼야 해서 vi.hoisted로 끌어올립니다.
const sentry = vi.hoisted(() => {
  // withScope 안에서 등록된 "이벤트 가공 함수"를 모아 둡니다.
  const processors: EventProcessor[] = [];
  return {
    processors,
    init: vi.fn(),
    captureException: vi.fn(),
    captureMessage: vi.fn(),
    withScope: vi.fn((callback: (scope: unknown) => void) =>
      callback({ addEventProcessor: (processor: EventProcessor) => processors.push(processor) }),
    ),
  };
});
// './sentry'를 가짜로 바꿉니다. 실제 Sentry는 내려받지도 실행하지도 않습니다.
vi.mock('./sentry', () => sentry);
// web-vitals도 아무것도 하지 않는 가짜로 바꿉니다.
vi.mock('web-vitals', () => ({ onCLS() {}, onINP() {}, onLCP() {}, onFCP() {}, onTTFB() {} }));

// 테스트마다 타이머·가짜 함수·환경 변수·모듈 캐시를 처음으로 되돌립니다.
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.resetModules();
});

it('load가 10초 안에 오지 않으면 한가할 때를 기다리지 않고 10초에 Sentry를 받는다', async () => {
  // 타이머를 가짜로 바꿔 시간을 마음대로 넘깁니다.
  vi.useFakeTimers();
  // 문서가 아직 로딩 중(load 전)인 것처럼 꾸밉니다.
  vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading');
  // 한가한 때가 오지 않는 브라우저: 기한에 다시 requestIdleCallback을 기다리면 받지 못합니다.
  const idleWindow = window as unknown as { requestIdleCallback?: () => number };
  const original = idleWindow.requestIdleCallback;
  idleWindow.requestIdleCallback = vi.fn(() => 0);
  // DSN이 있어야 Sentry를 켭니다.
  vi.stubEnv('NEXT_PUBLIC_SENTRY_DSN', 'https://key@o1.ingest.sentry.io/1');
  // 환경 변수를 바꾼 뒤에 모듈을 불러와야 그 값이 반영됩니다.
  const { initMonitoring } = await import('./index');
  sentry.init.mockClear();

  try {
    initMonitoring();
    // 9초까지는 받지 않고,
    await vi.advanceTimersByTimeAsync(9_000);
    expect(sentry.init).not.toHaveBeenCalled();
    // 10초가 되면 받기 시작합니다.
    await vi.advanceTimersByTimeAsync(1_000);
    await vi.waitFor(() => expect(sentry.init).toHaveBeenCalledTimes(1));
    // 전역 함수를 원래대로 되돌립니다.
  } finally {
    if (original) idleWindow.requestIdleCallback = original;
    else delete idleWindow.requestIdleCallback;
  }
});

it('load가 10초 안에 오면 기한을 거두고 한가할 때를 기다린다', async () => {
  vi.useFakeTimers();
  vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading');
  // 한가할 때 부를 함수를 모아 두었다가 직접 부릅니다.
  const idleCallbacks: Array<() => void> = [];
  const idleWindow = window as unknown as { requestIdleCallback?: (callback: () => void) => number };
  const original = idleWindow.requestIdleCallback;
  idleWindow.requestIdleCallback = vi.fn((callback: () => void) => idleCallbacks.push(callback));
  vi.stubEnv('NEXT_PUBLIC_SENTRY_DSN', 'https://key@o1.ingest.sentry.io/1');
  const { initMonitoring } = await import('./index');
  sentry.init.mockClear();

  try {
    initMonitoring();
    // 9초에 load 이벤트가 옵니다.
    await vi.advanceTimersByTimeAsync(9_000);
    window.dispatchEvent(new Event('load'));
    // 10초가 지나도 한가할 때가 오기 전에는 받지 않습니다.
    await vi.advanceTimersByTimeAsync(2_000);
    expect(sentry.init).not.toHaveBeenCalled();
    // 한가한 때가 온 것처럼 모아 둔 함수를 부릅니다.
    for (const callback of idleCallbacks) callback();
    await vi.waitFor(() => expect(sentry.init).toHaveBeenCalledTimes(1));
  } finally {
    if (original) idleWindow.requestIdleCallback = original;
    else delete idleWindow.requestIdleCallback;
  }
});

it('Sentry를 받기 전에 난 오류도 준비되면 처리되지 않은 오류로 보낸다', async () => {
  vi.stubEnv('NEXT_PUBLIC_SENTRY_DSN', 'https://key@o1.ingest.sentry.io/1');
  const { initMonitoring } = await import('./index');

  initMonitoring();
  // Sentry가 준비되기 전에 전역 오류를 일으킵니다.
  const error = new Error('첫 화면 오류');
  window.dispatchEvent(new ErrorEvent('error', { error }));

  // 준비된 뒤 그 오류가 전달돼야 합니다.
  await vi.waitFor(() => expect(sentry.captureException).toHaveBeenCalledWith(error));
  // 등록된 가공 함수가 '처리되지 않은 오류(onerror)'로 표시를 바꾸는지 봅니다.
  const event = { exception: { values: [{ mechanism: { type: 'generic', handled: true } }] } };
  for (const process of sentry.processors) process(event);
  expect(event.exception.values[0]?.mechanism).toEqual({ type: 'onerror', handled: false });
});

it('콘솔·세션·브레드크럼 연동은 끈다', async () => {
  vi.stubEnv('NEXT_PUBLIC_SENTRY_DSN', 'https://key@o1.ingest.sentry.io/1');
  const { initMonitoring } = await import('./index');

  initMonitoring();
  await vi.waitFor(() => expect(sentry.init).toHaveBeenCalled());
  // Sentry.init에 넘긴 설정에서 integrations 함수를 꺼냅니다.
  const { integrations } = sentry.init.mock.calls.at(-1)![0];
  // 기본 연동 네 개 중 전역 오류 처리기만 남아야 합니다.
  const kept = integrations(['Console', 'BrowserSession', 'Breadcrumbs', 'GlobalHandlers'].map((name) => ({ name })));
  expect(kept.map(({ name }: { name: string }) => name)).toEqual(['GlobalHandlers']);

  // 감싼 콜백의 인수와 직렬화된 객체는 보내지 않습니다.
  const { beforeSend } = sentry.init.mock.calls.at(-1)![0];
  expect(beforeSend({ extra: { arguments: ['secret'], __serialized__: { email: 'a@b.c' }, other: 1 } })).toEqual({
    extra: { other: 1 },
  });
  // 주소의 # 뒤(토큰 등)는 잘라 냅니다.
  expect(beforeSend({ request: { url: 'https://example.com/login#access_token=secret' } })).toEqual({
    request: { url: 'https://example.com/login' },
  });
});
