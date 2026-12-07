/**
 * 스키마(schemas.ts)가 @snb/domain·@snb/mocks의 타입과 똑같은지 타입 검사(pnpm typecheck)로 확인합니다.
 * 한쪽만 바꾸면 여기서 타입 오류가 납니다. 실행되는 코드는 없습니다.
 */
import type {
  adminUserSchema,
  apiErrorSchema,
  authResponseSchema,
  createOrderBodySchema,
  customsConfigSchema,
  dashboardStatsSchema,
  loginBodySchema,
  orderSchema,
  reviewSchema,
  signupBodySchema,
  swordSchema,
  userSchema,
} from './schemas';
import type { CustomsConfig, Order, Review, Sword, User } from '@snb/domain';
import type {
  AdminUser,
  ApiError,
  AuthResponse,
  CreateOrderBody,
  DashboardStats,
  LoginBody,
  SignupBody,
} from '@snb/mocks';
import type { z } from 'zod';

// 두 타입이 "정확히 같은지" 가리는 타입 수준의 비교입니다. 같으면 true, 다르면 false 타입이 됩니다.
type Equals<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
// 스키마에서 뽑은 타입과 손으로 쓴 타입이 같은지 봅니다.
type Same<Schema extends z.ZodTypeAny, Type> = Equals<z.infer<Schema>, Type>;

// 모든 쌍이 true여야 이 타입이 true가 됩니다. 하나라도 다르면 never가 되어 아래 줄에서 타입 오류가 납니다.
export type SchemaMatchesTypes = [
  Same<typeof swordSchema, Sword>,
  Same<typeof orderSchema, Order>,
  Same<typeof userSchema, User>,
  Same<typeof reviewSchema, Review>,
  Same<typeof customsConfigSchema, CustomsConfig>,
  Same<typeof adminUserSchema, AdminUser>,
  Same<typeof authResponseSchema, AuthResponse>,
  Same<typeof loginBodySchema, LoginBody>,
  Same<typeof signupBodySchema, SignupBody>,
  Same<typeof createOrderBodySchema, CreateOrderBody>,
  Same<typeof dashboardStatsSchema, DashboardStats>,
  Same<typeof apiErrorSchema, ApiError>,
] extends true[]
  ? true
  : never;

// true를 never 타입에 넣을 수 없으므로, 스키마와 타입이 어긋나면 여기서 컴파일이 멈춥니다.
const schemaMatchesTypes: SchemaMatchesTypes = true;
export default schemaMatchesTypes;
