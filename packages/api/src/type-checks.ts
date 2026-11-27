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

type Equals<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Same<Schema extends z.ZodTypeAny, Type> = Equals<z.infer<Schema>, Type>;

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

const schemaMatchesTypes: SchemaMatchesTypes = true;
export default schemaMatchesTypes;
