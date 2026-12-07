// 저장하는 사진의 모양입니다(형식과 바이트).
export interface StoredImage {
  type: string;
  data: ArrayBuffer;
}

// 사진 저장소가 갖춰야 할 두 동작입니다. 메모리 저장소와 IndexedDB 저장소가 같은 모양이라 바꿔 끼울 수 있습니다.
export interface ImageStore {
  put: (id: string, image: StoredImage) => Promise<void>;
  get: (id: string) => Promise<StoredImage | undefined>;
}

// IndexedDB의 데이터베이스 이름과 저장 칸 이름입니다.
const DB_NAME = 'snb-images';
const STORE = 'images';

/**
 * 메모리 저장소입니다(테스트, IndexedDB를 못 쓰는 환경).
 */
export function createMemoryImageStore(): ImageStore {
  const map = new Map<string, StoredImage>();
  return {
    put: async (id, image) => void map.set(id, image),
    get: async (id) => map.get(id),
  };
}

/**
 * IndexedDB를 엽니다. 콜백 방식의 API라 Promise로 감쌉니다.
 */
function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    // 처음 열 때(또는 버전이 오를 때) 저장 칸을 만듭니다.
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * IndexedDB를 쓸 수 없어 사진을 오래 둘 곳이 없을 때 던지는 오류입니다.
 */
export class ImageStoreUnavailableError extends Error {
  constructor() {
    super('이 브라우저에서는 사진을 저장할 수 없습니다.');
    this.name = 'ImageStoreUnavailableError';
  }
}

/**
 * 사진은 용량이 커서 localStorage(약 5MB) 대신 IndexedDB에 둡니다.
 * 쇼핑몰과 어드민(/admin)이 같은 출처라 같은 저장소를 함께 씁니다.
 * IndexedDB를 열지 못하면(사생활 보호 모드 등) 올리기를 거절합니다. 메모리에만 두면 상품에는 주소가 남는데
 * 새로고침 뒤 사진이 사라지기 때문입니다.
 */
export function createIndexedDbImageStore(): ImageStore {
  // 데이터베이스는 처음 쓸 때 한 번만 엽니다.
  let dbPromise: Promise<IDBDatabase | null> | null = null;
  const db = () => {
    // `??=`는 값이 없을 때만 넣는 연산자입니다. IndexedDB가 없거나 열지 못하면 null로 둡니다.
    dbPromise ??= typeof indexedDB === 'undefined' ? Promise.resolve(null) : openDb().catch(() => null);
    return dbPromise;
  };
  // 저장 칸에 요청 하나를 보내고 결과를 Promise로 받는 도우미입니다.
  const run = <T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>) =>
    db().then(
      (database) =>
        database &&
        new Promise<T>((resolve, reject) => {
          // 요청이 성공해도 용량 부족 등으로 트랜잭션이 취소될 수 있어, 커밋이 끝난 뒤에 성공으로 봅니다.
          const transaction = database.transaction(STORE, mode);
          const request = action(transaction.objectStore(STORE));
          transaction.oncomplete = () => resolve(request.result);
          transaction.onabort = () =>
            reject(transaction.error ?? new DOMException('사진 저장이 취소되었습니다.', 'AbortError'));
          request.onerror = () => reject(request.error);
        }),
    );

  return {
    // 저장: 저장소를 못 쓰면 오류로 알립니다.
    put: async (id, image) => {
      const database = await db();
      if (!database) throw new ImageStoreUnavailableError();
      await run('readwrite', (store) => store.put(image, id));
    },
    // 읽기: 저장소를 못 쓰면 "없음"으로 답합니다.
    get: async (id) => {
      const database = await db();
      if (!database) return undefined;
      return (await run<StoredImage | undefined>('readonly', (store) => store.get(id))) ?? undefined;
    },
  };
}
