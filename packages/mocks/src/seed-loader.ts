// HTTP 요청 라이브러리입니다.
import axios, { isAxiosError } from 'axios';

// 시드 묶음의 타입입니다.
import type { SeedBundle } from './db';

/**
 * 시드 JSON을 받는 axios 인스턴스입니다. `@snb/api`의 클라이언트와 같은 설정(타임아웃 없음, 같은 사이트 요청)이지만
 * Mock API 준비를 기다리는 플러그인이 없습니다. 시드는 Mock API를 시작하기 전에 받으므로, 시작을 기다리면 자기 자신을 기다리게 됩니다.
 * `@snb/api`가 테스트에서 `@snb/mocks`를 쓰므로, 순환을 피하려고 그 패키지를 가져오지 않고 axios만 씁니다.
 */
const seedHttp = axios.create({ timeout: 0, withCredentials: false });

/**
 * 시드 JSON을 받습니다. 응답이 실패하거나 모양이 다르면 오류로 알려 화면이 다시 시도할 수 있게 합니다.
 */
export async function loadSeed(url: string): Promise<SeedBundle> {
  // 받은 값은 무엇일지 모르므로 unknown으로 둡니다.
  let data: unknown;
  try {
    // 이미 선언한 변수에 구조 분해로 넣으려고 문장을 괄호로 감쌉니다.
    ({ data } = await seedHttp.get<unknown>(url, { responseType: 'json' }));
  } catch (error) {
    // 실패한 까닭(상태 코드)을 문구에 담습니다. cause에 원래 오류를 붙여 두면 추적하기 쉽습니다.
    const status = isAxiosError(error) ? error.response?.status : undefined;
    throw new Error(`Mock API 시드를 받지 못했습니다(${status ?? '응답 없음'}).`, { cause: error });
  }
  // 모양을 확인한 뒤에만 시드로 씁니다.
  if (!isSeedBundle(data)) throw new Error('Mock API 시드의 모양이 맞지 않습니다.');
  return data;
}

/**
 * 시드 묶음의 겉모양(버전, 도검·주문 목록, 추가 버전표)만 봅니다. 시드는 같은 사이트의 서버가 만든 값이라 안쪽까지는 보지 않습니다.
 * 반환 타입 `value is SeedBundle`은 타입 가드입니다. true를 돌려주면 TypeScript가 그 값을 SeedBundle로 봅니다.
 */
function isSeedBundle(value: unknown): value is SeedBundle {
  return (
    typeof value === 'object' &&
    value !== null &&
    'version' in value &&
    typeof value.version === 'number' &&
    'swords' in value &&
    Array.isArray(value.swords) &&
    'orders' in value &&
    Array.isArray(value.orders) &&
    'addedIn' in value &&
    typeof value.addedIn === 'object' &&
    value.addedIn !== null
  );
}
