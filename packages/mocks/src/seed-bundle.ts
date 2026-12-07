// 버전별로 더한 도검의 id 목록입니다.
import {
  CATALOG_V11_IDS,
  CATALOG_V12_IDS,
  CATALOG_V13_IDS,
  CATALOG_V14_IDS,
  CATALOG_V15_IDS,
  CATALOG_V18_IDS,
  CATALOG_V20_IDS,
} from './catalog';
// 시드로 DB를 만드는 함수와 타입입니다.
import { createDbWithSeed, type Db, seedAddedInFrom, type SeedBundle } from './db';
// 시드 주문·도검·시드 버전입니다.
import { SEED_ORDERS, SEED_SWORDS, SEED_VERSION } from './seed';

/**
 * 도검이 처음 들어온 시드 버전의 표입니다. 처음 16점(1)·도검 목록 확장(3) 뒤에 더한 도검만 적습니다.
 * RSS 피드가 "언제 들어온 도검인지" 알아내는 데 씁니다. 도검을 더하면 여기에 등록합니다.
 */
const ADDED_IN: Record<string, number> = {
  'sw-sajingeom': 4,
  'sw-chilseonggeom': 4,
  'sw-byeorungeom': 4,
  'sw-yedo': 4,
  'sw-bongukgeom': 4,
  'sw-egeking': 6,
  'sw-dojigiri': 6,
  'sw-wallace-sword': 6,
  // 1.1.0: 단검·대검 보충, 게임에 자주 나오는 이름의 실제 칼, 판타지·게임 분류
  // 버전별 id 목록을 { id: 버전 } 객체로 바꿔 펼칩니다. Object.fromEntries는 [키, 값] 쌍 배열을 객체로 만듭니다.
  ...Object.fromEntries(CATALOG_V11_IDS.map((id) => [id, 11])),
  // 1.2.0: 게임·작품 속 검(원작 이름 그대로 본뜬 팬 재현품)
  ...Object.fromEntries(CATALOG_V12_IDS.map((id) => [id, 12])),
  // 1.3.0: Fate 시리즈와 다른 작품의 검 1차(사용자 지시 "모든 시리즈를 다 원작대로")
  ...Object.fromEntries(CATALOG_V13_IDS.map((id) => [id, 13])),
  // 1.5.0: 「가공의 도검」 3단계 1차 16점
  ...Object.fromEntries(CATALOG_V14_IDS.map((id) => [id, 14])),
  // 1.6.0: 「가공의 도검」 3단계 2차 30점(사용자가 고른 목록과 봉뢰검)
  ...Object.fromEntries(CATALOG_V15_IDS.map((id) => [id, 15])),
  // 1.10.0: 생김새를 확인하지 못해 미뤘던 검 5점(키블레이드·모나드·기적의 검·라이트브링어·블랙파이어)
  ...Object.fromEntries(CATALOG_V18_IDS.map((id) => [id, 18])),
  // 1.16.0: 전설 금속 35점(미스릴·오리하르콘·아다만트·다마스쿠스강·운철·히히이로카네·우루)과 칠지도 등 5점
  ...Object.fromEntries(CATALOG_V20_IDS.map((id) => [id, 20])),
};

/**
 * 시드 전체입니다. 서버(시드 JSON 라우트·Node Mock 서버·테스트)만 이 모듈을 불러옵니다.
 * 브라우저 Mock API는 카탈로그 코드를 화면 묶음에 싣지 않으려고 이 값을 JSON(/mock-seed.json)으로 받습니다.
 */
export const SEED_BUNDLE: SeedBundle = {
  version: SEED_VERSION,
  swords: SEED_SWORDS,
  orders: SEED_ORDERS,
  addedIn: ADDED_IN,
};

/**
 * 도검이 처음 들어온 시드 버전을 알려 줍니다.
 */
export const seedAddedIn = (id: string): number => seedAddedInFrom(ADDED_IN, id);

/**
 * 시드로 메모리 DB를 만듭니다(서버·테스트용).
 */
export const createDb = (options: { storageKey?: string } = {}): Db => createDbWithSeed(SEED_BUNDLE, options);
