import axios, { isAxiosError } from 'axios';

import type { SeedBundle } from './db';

/**
 * 시드 JSON을 받는 axios 인스턴스. `@snb/api`의 클라이언트와 같은 설정(타임아웃 없음, 같은 사이트 요청)이지만
 * Mock API 준비를 기다리는 플러그인이 없습니다. 시드는 Mock API를 시작하기 전에 받으므로, 시작을 기다리면 자기 자신을 기다리게 됩니다.
 * `@snb/api`가 테스트에서 `@snb/mocks`를 쓰므로, 순환을 피하려고 그 패키지를 가져오지 않고 axios만 씁니다.
 */
const seedHttp = axios.create({ timeout: 0, withCredentials: false });

/** 시드 JSON을 받습니다. 응답이 실패하거나 모양이 다르면 오류로 알려 화면이 다시 시도할 수 있게 합니다. */
export async function loadSeed(url: string): Promise<SeedBundle> {
  let data: unknown;
  try {
    ({ data } = await seedHttp.get<unknown>(url, { responseType: 'json' }));
  } catch (error) {
    const status = isAxiosError(error) ? error.response?.status : undefined;
    throw new Error(`Mock API 시드를 받지 못했습니다(${status ?? '응답 없음'}).`, { cause: error });
  }
  if (!isSeedBundle(data)) throw new Error('Mock API 시드의 모양이 맞지 않습니다.');
  return data;
}

/** 시드 묶음의 겉모양(버전, 도검·주문 목록, 추가 버전표)만 봅니다. 시드는 같은 사이트의 서버가 만든 값입니다. */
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
