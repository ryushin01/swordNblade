// Node에서 HTTP 요청을 가로채는 MSW 서버를 만드는 함수입니다.
import { setupServer } from 'msw/node';

// 요청 핸들러를 만드는 함수와, 시드로 DB를 만드는 함수입니다.
import { createHandlers } from './handlers';
import { createDb } from './seed-bundle';

/**
 * 테스트용 Mock 서버를 만듭니다. 저장소 없이 메모리로만 동작합니다.
 * 돌려주는 server로 켜고 끄며, db로 테스트 상황(재고 0 등)을 직접 만들 수 있습니다.
 */
export function createMockServer() {
  const db = createDb();
  const server = setupServer(...createHandlers(db));
  return { server, db };
}
