// 도메인 타입과 기본 관세 설정입니다.
import { type CustomsConfig, DEFAULT_CUSTOMS_CONFIG, type Order, type Sword, type User } from '@snb/domain';

// Mock DB에 저장하는 전체 상태의 모양입니다. 이 객체 하나가 localStorage에 JSON으로 저장됩니다.
export interface DbState {
  swords: Sword[];
  orders: Order[];
  customs: CustomsConfig;
  // 이 데이터를 만든 시드 버전입니다. 없으면 1(버전을 두기 전 데이터)입니다.
  seedVersion?: number;
  // 회원입니다(비밀번호는 SHA-256 해시). 예전 데이터에는 없을 수 있어 선택 속성(?)입니다.
  users?: StoredUser[];
  // 로그인 세션입니다(USER_SESSION_TTL_MS가 지나면 무효).
  sessions?: Session[];
  // 어드민 데모 로그인 세션입니다(ADMIN_SESSION_TTL_MS가 지나면 무효). 만료를 두기 전 데이터에는 토큰 문자열만 있어 무효로 봅니다.
  adminSessions?: Array<AdminSession | string>;
  // 구매한 회원의 후기입니다.
  reviews?: StoredReview[];
}

// 저장되는 회원입니다. 화면에 주는 User에 비밀번호 해시와 찜 목록이 더해집니다.
export interface StoredUser extends User {
  passwordHash: string;
  // 찜한 도검 id입니다.
  wishlist?: string[];
}

// 저장되는 후기입니다. 작성자 이름은 저장하지 않고 응답할 때 회원에서 찾아 가려서 붙입니다.
export interface StoredReview {
  id: string;
  swordId: string;
  userId: string;
  rating: number;
  text: string;
  createdAt: string;
}

// 회원 로그인 세션입니다.
export interface Session {
  token: string;
  userId: string;
  createdAt: string;
}

// 어드민 로그인 세션입니다.
export interface AdminSession {
  token: string;
  createdAt: string;
}

// Mock DB가 주는 세 동작입니다. write는 "지금 상태를 받아 새 상태를 돌려주는 함수"를 받습니다.
export interface Db {
  read: () => DbState;
  write: (update: (state: DbState) => DbState) => DbState;
  reset: () => void;
}

/**
 * 시드 데이터 묶음입니다. 서버(시드 JSON 라우트·Node Mock 서버·테스트)는 seed-bundle.ts에서 모듈로 받고,
 * 브라우저 Mock API는 카탈로그 코드를 화면 묶음에 싣지 않으려고 시드 JSON 라우트(/mock-seed.json)에서 받습니다.
 */
export interface SeedBundle {
  // 시드 버전입니다(seed.ts의 SEED_VERSION). 저장된 데이터가 이보다 낮으면 migrateSeed로 맞춥니다.
  version: number;
  swords: Sword[];
  orders: Order[];
  // 처음 16점(1)·도검 목록 확장(3) 뒤에 더한 도검이 들어온 시드 버전입니다.
  addedIn: Record<string, number>;
}

/**
 * 도검이 처음 들어온 시드 버전입니다. 처음 16점은 1, 도검 목록 확장은 3이고, 그 뒤에 더한 것은 addedIn에 적혀 있습니다.
 */
export function seedAddedInFrom(addedIn: Record<string, number>, id: string): number {
  // 표에 없으면 id 모양으로 가릅니다. `sw-001`처럼 숫자 세 자리면 처음 16점입니다.
  return addedIn[id] ?? (/^sw-\d{3}$/.test(id) ? 1 : 3);
}

/**
 * 시드 가격을 바꾼 도검입니다(옛 기본값 → 새 값). before 버전보다 낮은 데이터에만 적용합니다.
 * 그 뒤의 데이터에서 어드민이 옛 기본값과 같은 가격을 정했으면 그대로 둡니다(시드 버전이 오를 때마다 다시 바꾸지 않음).
 */
const PRICE_FIXES: Record<string, { from: number; to: number; before: number }> = {
  'sw-001': { from: 6_800_000, to: 17_600_000, before: 9 },
};

/**
 * 출처 대조로 원어·영어 이름과 출고국을 바로잡은 도검과 바로잡은 시드 버전입니다. 그보다 낮은 데이터에서만 새 값으로 바꿉니다
 * (한국어 이름·가격은 둠, 그 뒤 어드민이 고친 값은 둠).
 */
const IDENTITY_FIXED_IN: Record<string, number> = { 'sw-kuruchi': 7 };

/**
 * 출처를 확인하지 못했거나 다른 도검으로 바꿔 시드에서 뺀 도검입니다. 예전 데이터에서도 지웁니다.
 */
const REMOVED_SEED_IDS = [
  'sw-ings-sword',
  'sw-hwer',
  'sw-ecke-king',
  'sw-samingeom',
  // 1.2.0: 원작의 합체검(fusion-swords)으로 바꾼 창작 대검
  'sw-threefold-greatsword',
];

// 깊은 복사입니다. structuredClone은 안쪽 객체·배열까지 새로 만들어, 복사본을 고쳐도 원본이 바뀌지 않습니다.
const clone = <T>(value: T): T => structuredClone(value);

// 시드로 처음 상태를 만듭니다. 시드 원본이 바뀌지 않게 복사해서 씁니다.
const seedState = (seed: SeedBundle): DbState => ({
  swords: clone(seed.swords),
  orders: clone(seed.orders),
  customs: clone(DEFAULT_CUSTOMS_CONFIG),
  seedVersion: seed.version,
});

/**
 * 예전 시드로 저장된 데이터를 새 시드에 맞춥니다.
 * - 시드 도검: 그림·형태·설명·이야기·번역·제원은 새 시드로 바꾸고, 이름·가격·재고 같은 판매 정보는 그대로 둡니다.
 * - 새 시드에만 있는 도검은 뒤에 더하고, 어드민에서 만든 도검과 주문은 건드리지 않습니다.
 */
export function migrateSeed(state: DbState, seed: SeedBundle): DbState {
  // 이미 최신 시드면 그대로 돌려줍니다.
  if ((state.seedVersion ?? 1) >= seed.version) return state;
  // id로 빨리 찾을 수 있게 Map을 만듭니다.
  const byId = new Map(state.swords.map((sword) => [sword.id, sword]));
  const storedVersion = state.seedVersion ?? 1;
  const swords = state.swords.map((sword) => {
    // 시드에 없는 도검(어드민에서 만든 것)은 그대로 둡니다.
    const seeded = seed.swords.find((item) => item.id === sword.id);
    if (!seeded) return sword;
    return {
      ...sword,
      // 이름·출고국을 바로잡기 전 데이터에서만 그 값을 새 시드로 바꿉니다.
      ...(storedVersion < (IDENTITY_FIXED_IN[sword.id] ?? 0)
        ? { nameOriginal: seeded.nameOriginal, nameEn: seeded.nameEn, origin: seeded.origin }
        : {}),
      // 아래는 "내용"에 해당하는 값이라 언제나 새 시드를 따릅니다.
      kind: seeded.kind,
      category: seeded.category,
      era: seeded.era,
      summary: seeded.summary,
      description: seeded.description,
      stories: clone(seeded.stories),
      specs: { ...clone(seeded.specs) },
      art: clone(seeded.art),
      ...(seeded.translations ? { translations: clone(seeded.translations) } : {}),
      // 할인은 판매 정보라 어드민 값을 지키고, 할인이 생기기 전(버전 10 미만) 데이터에만 시드 할인을 채웁니다.
      ...(storedVersion < 10 && seeded.discount && sword.discount === undefined
        ? { discount: clone(seeded.discount) }
        : {}),
    };
  });
  // 저장된 데이터보다 나중 시드 버전에 들어온 도검만 더합니다. 어드민에서 지운 예전 시드 도검은 되살리지 않습니다.
  // 삼인검이 남아 있으면 본국검으로 바꾸기 전 데이터라, 그때 없던 본국검을 채웁니다(지운 것이 아님).
  const beforeBongukgeom = byId.has('sw-samingeom');
  const added = seed.swords
    .filter(
      (item) =>
        !byId.has(item.id) &&
        (seedAddedInFrom(seed.addedIn, item.id) > storedVersion || (beforeBongukgeom && item.id === 'sw-bongukgeom')),
    )
    .map(clone);
  // 시드에서 뺀 도검은 저장된 데이터에서도 지웁니다.
  const kept = swords.filter((sword) => !REMOVED_SEED_IDS.includes(sword.id));
  // 시드 가격을 바꾼 도검은, 저장된 가격이 옛 기본값 그대로일 때만 새 가격으로 맞춥니다(어드민에서 고친 가격은 둠).
  const repriced = kept.map((sword) => {
    const fix = PRICE_FIXES[sword.id];
    return fix && storedVersion < fix.before && sword.price === fix.from ? { ...sword, price: fix.to } : sword;
  });
  // 고친 도검 뒤에 새 도검을 붙이고 시드 버전을 올립니다.
  return { ...state, swords: [...repriced, ...added], seedVersion: seed.version };
}

/**
 * 번역 속성이 없는 시드 도검(번역을 두기 전에 저장된 데이터)에 시드 번역을 채웁니다.
 * 화면이 번역 보정표를 따로 싣지 않도록 Mock API가 돌려주기 전에 맞춥니다.
 * 어드민에서 비운 번역({})과 어드민에서 만든 도검은 그대로 두고, 채운 것이 없으면 같은 상태를 돌려줍니다.
 */
function withSeedTranslations(state: DbState, seed: SeedBundle): DbState {
  // 하나라도 채웠는지 기억합니다.
  let filled = false;
  const swords = state.swords.map((sword) => {
    // 번역 속성이 있으면(비운 {} 포함) 건드리지 않습니다.
    if (sword.translations !== undefined) return sword;
    const translations = seed.swords.find((item) => item.id === sword.id)?.translations;
    if (!translations) return sword;
    filled = true;
    return { ...sword, translations: clone(translations) };
  });
  return filled ? { ...state, swords } : state;
}

/**
 * 메모리 DB입니다. storageKey를 주면 브라우저 localStorage에 저장해 새로고침 후에도 유지합니다.
 * 저장소에 접근할 수 없는 환경(사생활 보호 모드 등)에서는 메모리로만 동작합니다.
 * 시드는 인자로 받습니다(브라우저는 시드 JSON, 서버·테스트는 seed-bundle.ts의 createDb).
 */
export function createDbWithSeed(seed: SeedBundle, options: { storageKey?: string } = {}): Db {
  const { storageKey } = options;

  // 불러오면서 고친 내용(시드 맞춤·번역 채움)을 저장해야 하는지 기억합니다.
  let needsSave = false;

  /**
   * 저장된 값을 읽습니다. 값이 없거나, 저장소를 못 쓰거나, 모양이 맞지 않으면 null입니다.
   * 읽을 때마다 다시 불러오므로 깨진 값 하나가 모든 요청을 막지 않게 모양을 확인합니다.
   */
  const loadStored = (): DbState | null => {
    if (!storageKey) return null;
    try {
      // globalThis: 브라우저(window)든 Node든 쓸 수 있는 전역 객체입니다. Node에는 localStorage가 없어 `?.`로 건너뜁니다.
      const raw = globalThis.localStorage?.getItem(storageKey);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<DbState> | null;
      // 꼭 있어야 하는 세 속성만 확인합니다.
      if (parsed && Array.isArray(parsed.swords) && Array.isArray(parsed.orders) && parsed.customs) {
        const stored = parsed as DbState;
        if ((stored.seedVersion ?? 1) < seed.version) {
          // 예전 시드로 저장된 데이터는 새 시드에 맞추고, 저장은 persist가 준비된 뒤에 합니다.
          needsSave = true;
          return migrateSeed(stored, seed);
        }
        // 최신 시드면 빠진 번역만 채웁니다. 채운 것이 있으면(새 객체가 돌아오면) 저장할 일로 표시합니다.
        const filled = withSeedTranslations(stored, seed);
        if (filled !== stored) needsSave = true;
        return filled;
      }
      // 저장소를 못 쓰거나 JSON이 깨졌으면 아래에서 null을 돌려줘 메모리 상태를 씁니다.
    } catch {}
    return null;
  };

  // 지금 상태입니다. 저장된 값이 있으면 그것으로, 없으면 시드로 시작합니다.
  let state = loadStored() ?? seedState(seed);

  /**
   * 저장된 값이 있을 때만 메모리 상태를 바꿉니다. 없으면 지금 상태를 유지합니다.
   */
  const refresh = () => {
    const stored = loadStored();
    if (stored) state = stored;
  };

  // 지금 상태를 저장소에 씁니다. 용량 초과 등으로 실패해도 메모리 상태로 계속 동작합니다.
  const persist = () => {
    if (!storageKey) return;
    try {
      globalThis.localStorage?.setItem(storageKey, JSON.stringify(state));
    } catch {}
  };
  // 불러오면서 고친 내용이 있으면 한 번만 저장합니다.
  const saveIfMigrated = () => {
    if (!needsSave) return;
    needsSave = false;
    persist();
  };
  // DB를 만들자마자 한 번 확인합니다.
  saveIfMigrated();

  return {
    // 읽기: 같은 출처의 다른 앱(쇼핑몰·어드민)이 바꾼 내용을 보도록 읽을 때마다 저장소에서 다시 불러옵니다.
    read: () => {
      refresh();
      saveIfMigrated();
      return state;
    },
    // 쓰기: 최신 상태를 불러와 복사본을 고치게 하고, 결과를 저장합니다.
    write: (update) => {
      refresh();
      state = update(clone(state));
      persist();
      return state;
    },
    // 초기화: 시드 상태로 되돌립니다.
    reset: () => {
      state = seedState(seed);
      persist();
    },
  };
}
