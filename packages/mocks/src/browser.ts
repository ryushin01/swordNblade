// 브라우저의 서비스 워커로 요청을 가로채는 MSW 워커를 만드는 함수입니다.
import { setupWorker } from 'msw/browser';

// 시드로 Mock DB를 만드는 함수입니다.
import { createDbWithSeed } from './db';
// 요청 핸들러를 만드는 함수입니다.
import { createHandlers } from './handlers';
// 사진을 IndexedDB에 저장하는 저장소입니다.
import { createIndexedDbImageStore } from './image-store';
// 페이지 안에서 답하는 fetch와 그 타입입니다.
import { createInPageFetch, type InPageFetch } from './in-page-fetch';
// 시드 JSON을 받는 함수입니다.
import { loadSeed } from './seed-loader';

// 핸들러 타입입니다.
import type { RequestHandler } from 'msw';

// 앱이 하위 경로(@snb/mocks/browser)만으로 필요한 것을 가져올 수 있게 다시 내보냅니다.
export { createInPageFetch, type InPageFetch } from './in-page-fetch';

// 시작 작업을 한 번만 하도록 Promise를 기억합니다.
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
  // Mock DB를 저장할 localStorage 키입니다.
  storageKey: string;
  // 시드 JSON 주소입니다(앱의 /mock-seed.json 라우트, 어드민은 /admin/mock-seed.json).
  // 카탈로그 코드를 화면 묶음에 싣지 않으려고 시드는 시작할 때 받아 옵니다.
  seedUrl: string;
  // 응답을 일부러 늦추는 시간(ms)입니다. 실제 서버처럼 로딩 상태가 보이게 합니다.
  latency?: number;
  // 서비스 워커 파일의 주소입니다.
  serviceWorkerUrl?: string;
  // 시작을 기다리는 최대 시간(ms)입니다.
  startTimeout?: number;
  // 워커가 맡을 범위입니다. 기본은 워커 파일이 있는 폴더입니다.
  serviceWorkerScope?: string;
}): Promise<InPageFetch | undefined> {
  if (!started) {
    // 만든 핸들러를 기억해 둡니다. 서비스 워커가 실패하면 페이지 안 모드에서 다시 씁니다.
    let handlers: RequestHandler[] | null = null;
    // 1) 시드를 받고 → 2) DB와 핸들러를 만들고 → 3) 서비스 워커를 시작합니다.
    const start = loadSeed(options.seedUrl).then((seed) => {
      const db = createDbWithSeed(seed, { storageKey: options.storageKey });
      const created = createHandlers(db, {
        // 응답 지연(기본 250ms), 사진 저장소, 어드민 인증 요구를 설정합니다.
        latency: options.latency ?? 250,
        images: createIndexedDbImageStore(),
        requireAdmin: true,
      });
      handlers = created;
      return setupWorker(...created).start({
        // 핸들러가 없는 요청(화면·그림 파일 등)은 그대로 네트워크로 보냅니다. quiet: 콘솔 안내를 끕니다.
        onUnhandledFrame: 'bypass',
        quiet: true,
        serviceWorker: {
          url: options.serviceWorkerUrl ?? '/mockServiceWorker.js',
          options: options.serviceWorkerScope ? { scope: options.serviceWorkerScope } : undefined,
        },
      });
    });
    // 제한 시간 안에 시작하면 undefined(서비스 워커 모드), 실패하면 아래에서 대안을 고릅니다.
    started = withStartTimeout(start, options.startTimeout ?? START_TIMEOUT).then(
      () => undefined,
      (error: unknown) => {
        // 시드를 받지 못했으면 돌릴 핸들러가 없으므로 실패로 알리고, 다음 요청에서 시드부터 다시 받습니다.
        if (!handlers) {
          started = null;
          throw error;
        }
        // 핸들러는 있는데 서비스 워커만 실패했으면 페이지 안에서 답하는 fetch를 돌려줍니다.
        console.warn('서비스 워커로 Mock API를 시작하지 못해 페이지 안에서 답합니다.', error);
        return createInPageFetch(handlers);
      },
    );
  }
  return started;
}

/**
 * 시드를 받고 서비스 워커를 시작하기까지 기다리는 최대 시간입니다.
 */
const START_TIMEOUT = 10_000;
// "이미 한 번 새로고침했다"는 표시를 남기는 sessionStorage 키입니다.
const RELOAD_FLAG = '__snb_mock_reload__';

/**
 * 시작 작업에 제한 시간을 겁니다.
 * 페이지가 새로 열리는 도중 등록이 끊기면 서비스 워커 시작이 끝나지 않아 화면이 '불러오는 중'에 머물 수 있습니다.
 * 제한 시간을 넘기면 한 번만 새로고침해 다시 시작하고, 그래도 안 되면 오류로 알려 startMockApi가 페이지 안 모드로 바꾸게 합니다.
 */
function withStartTimeout<T>(start: Promise<T>, timeout: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  // 제한 시간이 지나면 실패하는 Promise입니다. Promise<never>는 "성공하는 일이 없다"는 뜻입니다.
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
      // 표시를 남기는 데 성공했을 때만 새로고침합니다.
      if (marked) window.location.reload();
      // 새로고침이 일어나지 않아도 페이지 안 모드로 바꿀 수 있게 언제나 실패로 알립니다.
      reject(new Error('Mock API를 시작하지 못했습니다.'));
    }, timeout);
  });
  // Promise.race: 둘 중 먼저 끝나는 쪽의 결과를 따릅니다(시작 성공 vs 제한 시간).
  return Promise.race([start, limit]).then(
    (value) => {
      // 성공하면 타이머를 멈추고 새로고침 표시를 지웁니다.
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

/**
 * sessionStorage를 쓰는 코드를 감싸, 막혀 있는 브라우저에서도 예외 대신 null을 돌려줍니다.
 */
function safeSession<T>(read: () => T): T | null {
  try {
    return read();
  } catch {
    return null;
  }
}
