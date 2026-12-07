// 어드민 전체에서 쓰는 고정 설정값입니다.
export const SITE = {
  // 화면 제목에 쓰는 이름입니다.
  name: 'Sword & Blade 어드민',
  // Mock 데이터 저장 키입니다. 쇼핑몰과 같은 출처(/admin)에서 열리므로 같은 키로 Mock 데이터를 함께 씁니다.
  mockStorageKey: 'snb-db-v1',
  // next.config.ts의 basePath입니다. Link·router 밖의 일반 링크에는 직접 붙여야 합니다.
  basePath: '/admin',
  // 쇼핑몰은 같은 출처의 루트에 있습니다.
  shopUrl: '/',
} as const;
