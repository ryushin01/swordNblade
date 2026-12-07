// 어드민 로그인 토큰을 저장하는 localStorage 키입니다.
const KEY = 'snb-admin-session-v1';
// 토큰이 바뀌면 알려 줄 함수들입니다. React의 useSyncExternalStore가 여기에 등록합니다.
const listeners = new Set<() => void>();

/**
 * 어드민 데모 로그인 토큰을 읽습니다. 로그아웃 상태면 null입니다. (서버 렌더에서는 알 수 없어 쓰는 쪽이 undefined로 둡니다.)
 */
export function getAdminToken(): string | null {
  // 저장소 읽기가 막힌 브라우저에서도 멈추지 않게 감쌉니다.
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

/**
 * 토큰을 저장하거나(로그인) 지우고(로그아웃), 듣고 있는 쪽에 알립니다.
 */
export function setAdminToken(token: string | null) {
  try {
    if (token) window.localStorage.setItem(KEY, token);
    else window.localStorage.removeItem(KEY);
  } catch {
    // 저장소를 못 쓰면 로그인을 유지할 수 없습니다.
  }
  // 등록된 함수들을 불러 화면이 다시 그려지게 합니다.
  listeners.forEach((listener) => listener());
}

/**
 * 다른 탭에서 로그인·로그아웃하면(같은 키가 바뀌거나 저장소를 비우면) 이 탭도 따릅니다.
 */
const onStorage = (event: StorageEvent) => {
  if (event.key === KEY || event.key === null) listeners.forEach((listener) => listener());
};

/**
 * 토큰 변화를 구독합니다(useSyncExternalStore용). 돌려주는 함수를 부르면 구독을 풉니다.
 */
export function subscribeAdminToken(listener: () => void) {
  // 첫 구독자가 생길 때만 storage 이벤트를 듣기 시작합니다.
  if (listeners.size === 0) window.addEventListener('storage', onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    // 마지막 구독자가 떠나면 듣기를 풉니다.
    if (listeners.size === 0) window.removeEventListener('storage', onStorage);
  };
}
