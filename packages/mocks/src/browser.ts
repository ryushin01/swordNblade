import { setupWorker } from 'msw/browser';

import { createDbWithSeed } from './db';
import { createHandlers } from './handlers';
import { createIndexedDbImageStore } from './image-store';
import { createInPageFetch, type InPageFetch } from './in-page-fetch';
import { loadSeed } from './seed-loader';

import type { RequestHandler } from 'msw';

export { createInPageFetch, type InPageFetch } from './in-page-fetch';

let started: Promise<InPageFetch | undefined> | null = null;

/**
 * 브라우저에서 Mock API를 켭니다. 여러 번 불러도 한 번만 시작합니다.
 * 데이터는 localStorage(storageKey)에 남아 새로고침해도 유지됩니다.
 *
 * 서비스 워커를 쓸 수 없으면(쿠키 차단으로 등록이 거부됨, 등록이 끝나지 않음 등) 화면이 비지 않도록
 * 같은 핸들러를 페이지 안에서 돌리는 함수(InPageFetch)를 돌려줍니다. 서비스 워커로 시작했으면 undefined입니다.
 * 페이지 안 모드에서는 XHR(axios)로 보내는 API 요청만 답하므로, 어드민에서 올린 사진(<img src="/api/images/…">)은 보이지 않습니다.
 */
export function startMockApi(options: {
  storageKey: string;
  /**
   * 시드 JSON 주소(앱의 /mock-seed.json 라우트, 어드민은 /admin/mock-seed.json).
   * 카탈로그 코드를 화면 묶음에 싣지 않으려고 시드는 시작할 때 받아 옵니다.
   */
  seedUrl: string;
  latency?: number;
  serviceWorkerUrl?: string;
  /** 워커가 맡을 범위. 기본은 워커 파일이 있는 폴더 */
  /** 시작을 기다리는 최대 시간(ms) */
  startTimeout?: number;
  serviceWorkerScope?: string;
}): Promise<InPageFetch | undefined> {
  if (!started) {
    let handlers: RequestHandler[] | null = null;
    const start = loadSeed(options.seedUrl).then((seed) => {
      const db = createDbWithSeed(seed, { storageKey: options.storageKey });
      const created = createHandlers(db, {
        latency: options.latency ?? 250,
        images: createIndexedDbImageStore(),
        requireAdmin: true,
      });
      handlers = created;
      return setupWorker(...created).start({
        onUnhandledFrame: 'bypass',
        quiet: true,
        serviceWorker: {
          url: options.serviceWorkerUrl ?? '/mockServiceWorker.js',
          options: options.serviceWorkerScope ? { scope: options.serviceWorkerScope } : undefined,
        },
      });
    });
    started = withStartTimeout(start, options.startTimeout ?? START_TIMEOUT).then(
      () => undefined,
      (error: unknown) => {
        // 시드를 받지 못했으면 돌릴 핸들러가 없으므로 실패로 알리고, 다음 요청에서 시드부터 다시 받습니다.
        if (!handlers) {
          started = null;
          throw error;
        }
        console.warn('서비스 워커로 Mock API를 시작하지 못해 페이지 안에서 답합니다.', error);
        return createInPageFetch(handlers);
      },
    );
  }
  return started;
}

/** 시드를 받고 서비스 워커를 시작하기까지 기다리는 최대 시간 */
const START_TIMEOUT = 10_000;
const RELOAD_FLAG = '__snb_mock_reload__';

/**
 * 페이지가 새로 열리는 도중 등록이 끊기면 서비스 워커 시작이 끝나지 않아 화면이 '불러오는 중'에 머물 수 있습니다.
 * 제한 시간을 넘기면 한 번만 새로고침해 다시 시작하고, 그래도 안 되면 오류로 알려 startMockApi가 페이지 안 모드로 바꾸게 합니다.
 */
function withStartTimeout<T>(start: Promise<T>, timeout: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      // 새로고침은 한 번만 합니다. 표시를 남기지 못하는 환경(세션 저장소 사용 불가)에서는 새로고침이 반복될 수 있어 하지 않습니다.
      const firstTimeout = safeSession(() => sessionStorage.getItem(RELOAD_FLAG)) === null;
      const marked =
        firstTimeout &&
        safeSession(() => {
          sessionStorage.setItem(RELOAD_FLAG, '1');
          return sessionStorage.getItem(RELOAD_FLAG);
        }) === '1';
      if (marked) window.location.reload();
      // 새로고침이 일어나지 않아도 페이지 안 모드로 바꿀 수 있게 언제나 실패로 알립니다.
      reject(new Error('Mock API를 시작하지 못했습니다.'));
    }, timeout);
  });
  return Promise.race([start, limit]).then(
    (value) => {
      clearTimeout(timer);
      safeSession(() => sessionStorage.removeItem(RELOAD_FLAG));
      return value;
    },
    (error: unknown) => {
      // 먼저 실패했으면 타이머를 멈춥니다. 새로고침 표시는 성공할 때까지 둡니다.
      clearTimeout(timer);
      throw error;
    },
  );
}

function safeSession<T>(read: () => T): T | null {
  try {
    return read();
  } catch {
    return null;
  }
}
