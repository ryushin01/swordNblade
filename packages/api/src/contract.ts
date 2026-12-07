// makeApi: 엔드포인트 목록을 Zodios가 이해하는 계약으로 만들어 줍니다.
import { makeApi } from '@zodios/core';
// zod: 값의 모양을 검사하는 스키마 라이브러리입니다.
import { z } from 'zod';

// 요청·응답 모양의 스키마들입니다.
import {
  adminUserSchema,
  authResponseSchema,
  createOrderBodySchema,
  customsConfigSchema,
  dashboardStatsSchema,
  loginBodySchema,
  noContentSchema,
  orderSchema,
  orderStatusSchema,
  reviewSchema,
  signupBodySchema,
  swordCategorySchema,
  swordInputSchema,
  swordSchema,
  userSchema,
} from './schemas';

// 요청 본문·경로 인자 정의를 짧게 쓰려는 도우미입니다.
const body = <T extends z.ZodTypeAny>(schema: T) => ({ name: 'body', type: 'Body', schema }) as const;
const path = (name: string) => ({ name, type: 'Path', schema: z.string() }) as const;
/**
 * 사진 올리기 본문입니다. 앱이 만든 FormData(파일 이름 포함)를 그대로 보냅니다.
 */
const imageForm = body(z.instanceof(FormData));
// 사진 올리기의 응답(올린 사진의 주소)입니다.
const imageUrl = z.object({ url: z.string() });

/**
 * 쇼핑몰과 어드민이 함께 쓰는 Mock API(@snb/mocks 핸들러)의 계약입니다.
 * 엔드포인트마다 method(방식)·path(주소)·alias(부를 이름)·parameters(인자)·response(응답 스키마)를 적습니다.
 * 경로 인자(:slug 등)는 Zodios가 그대로 끼워 넣으므로, 필요한 곳은 부르는 쪽에서 encodeURIComponent로 감쌉니다.
 */
export const snbApi = makeApi([
  // 상품: 목록·한 점·만들기·고치기·지우기·후기·사진 올리기.
  {
    method: 'get',
    path: '/api/swords',
    alias: 'getSwords',
    parameters: [{ name: 'category', type: 'Query', schema: swordCategorySchema.optional() }],
    response: z.array(swordSchema),
  },
  { method: 'get', path: '/api/swords/:slug', alias: 'getSword', parameters: [path('slug')], response: swordSchema },
  {
    method: 'post',
    path: '/api/swords',
    alias: 'createSword',
    parameters: [body(swordInputSchema)],
    response: swordSchema,
  },
  {
    method: 'put',
    path: '/api/swords/:id',
    alias: 'updateSword',
    parameters: [path('id'), body(swordInputSchema)],
    response: swordSchema,
  },
  {
    method: 'delete',
    path: '/api/swords/:id',
    alias: 'deleteSword',
    parameters: [path('id')],
    response: noContentSchema,
  },
  {
    method: 'get',
    path: '/api/swords/:slug/reviews',
    alias: 'getReviews',
    parameters: [path('slug')],
    response: z.array(reviewSchema),
  },
  {
    method: 'post',
    path: '/api/swords/:slug/reviews',
    alias: 'createReview',
    parameters: [path('slug'), body(z.object({ rating: z.number(), text: z.string() }))],
    response: reviewSchema,
  },
  { method: 'post', path: '/api/images', alias: 'uploadImage', parameters: [imageForm], response: imageUrl },
  // 관세·환율 설정 읽기·저장.
  { method: 'get', path: '/api/customs-config', alias: 'getCustomsConfig', response: customsConfigSchema },
  {
    method: 'put',
    path: '/api/customs-config',
    alias: 'saveCustomsConfig',
    parameters: [body(customsConfigSchema)],
    response: customsConfigSchema,
  },
  // 주문: 목록·한 건·만들기·비회원 조회·상태 변경.
  { method: 'get', path: '/api/orders', alias: 'getOrders', response: z.array(orderSchema) },
  { method: 'get', path: '/api/orders/:id', alias: 'getOrder', parameters: [path('id')], response: orderSchema },
  {
    method: 'post',
    path: '/api/orders',
    alias: 'createOrder',
    parameters: [body(createOrderBodySchema)],
    response: orderSchema,
  },
  {
    method: 'post',
    path: '/api/orders/lookup',
    alias: 'lookupOrder',
    parameters: [body(z.object({ id: z.string(), email: z.string() }))],
    response: z.object({ id: z.string(), accessKey: z.string() }),
  },
  {
    method: 'patch',
    path: '/api/orders/:id',
    alias: 'updateOrderStatus',
    parameters: [path('id'), body(z.object({ status: orderStatusSchema }))],
    response: orderSchema,
  },
  // 회원: 가입·로그인·로그아웃·내 정보·내 주문·주문 취소·프로필·찜.
  {
    method: 'post',
    path: '/api/auth/signup',
    alias: 'signup',
    parameters: [body(signupBodySchema)],
    response: authResponseSchema,
  },
  {
    method: 'post',
    path: '/api/auth/login',
    alias: 'login',
    parameters: [body(loginBodySchema)],
    response: authResponseSchema,
  },
  { method: 'post', path: '/api/auth/logout', alias: 'logout', response: noContentSchema },
  { method: 'get', path: '/api/auth/me', alias: 'getMe', response: userSchema },
  { method: 'get', path: '/api/me/orders', alias: 'getMyOrders', response: z.array(orderSchema) },
  {
    method: 'post',
    path: '/api/me/orders/:id/cancel',
    alias: 'cancelMyOrder',
    parameters: [path('id')],
    response: orderSchema,
  },
  {
    method: 'put',
    path: '/api/me/profile',
    alias: 'updateProfile',
    parameters: [body(z.object({ avatarUrl: z.string().nullable() }))],
    response: userSchema,
  },
  { method: 'get', path: '/api/me/wishlist', alias: 'getWishlist', response: z.array(z.string()) },
  {
    method: 'put',
    path: '/api/me/wishlist',
    alias: 'saveWishlist',
    parameters: [body(z.array(z.string()))],
    response: z.array(z.string()),
  },
  // 어드민: 로그인·로그아웃·회원 목록·통계.
  {
    method: 'post',
    path: '/api/admin/login',
    alias: 'adminLogin',
    parameters: [body(loginBodySchema)],
    response: z.object({ token: z.string() }),
  },
  { method: 'post', path: '/api/admin/logout', alias: 'adminLogout', response: noContentSchema },
  { method: 'get', path: '/api/users', alias: 'getUsers', response: z.array(adminUserSchema) },
  { method: 'get', path: '/api/stats', alias: 'getStats', response: dashboardStatsSchema },
]);

// 계약의 타입입니다. 클라이언트 타입(ZodiosInstance<SnbApi>)에 씁니다.
export type SnbApi = typeof snbApi;
