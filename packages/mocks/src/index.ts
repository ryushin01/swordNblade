// @snb/mocks 패키지의 공개 API입니다. 백엔드가 없는 이 프로젝트에서 "서버 역할"을 하는 코드(시드 데이터, Mock DB, MSW 핸들러)를 담습니다.
// 주의: 화면 코드는 이 묶음을 값으로 불러오지 않습니다(도검 시드가 번들에 들어감). `import type`이나 하위 경로(@snb/mocks/browser 등)를 씁니다.
//
// 어드민 데모 계정입니다.
export { ADMIN_DEMO_ACCOUNT } from './admin-account';
// 회원 관련 타입과 비밀번호 해시 함수입니다.
export { type AdminUser, type AuthResponse, hashPassword, type LoginBody, type SignupBody } from './auth-handlers';
// Mock DB와 그 상태·시드의 타입입니다.
export { type Db, type DbState, type SeedBundle } from './db';
export { type Session, type StoredUser } from './db';
// MSW 핸들러를 만드는 함수와 요청·응답 타입입니다.
export {
  type ApiError,
  createHandlers,
  type CreateOrderBody,
  type DashboardStats,
  type HandlerOptions,
  MAX_IMAGE_BYTES,
} from './handlers';
// 사진 저장소(IndexedDB·메모리)입니다.
export {
  createIndexedDbImageStore,
  createMemoryImageStore,
  type ImageStore,
  ImageStoreUnavailableError,
  type StoredImage,
} from './image-store';
// 서비스 워커 없이 페이지 안에서 답하는 fetch입니다.
export { createInPageFetch, type InPageFetch } from './in-page-fetch';
// 시드 도검과 시드 주문입니다.
export { SEED_ORDERS, SEED_SWORDS } from './seed';
// 시드로 Mock DB를 만드는 함수와 시드 묶음입니다.
export { createDb, SEED_BUNDLE } from './seed-bundle';
