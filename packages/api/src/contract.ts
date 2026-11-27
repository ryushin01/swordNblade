import { makeApi } from '@zodios/core';
import { z } from 'zod';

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

const body = <T extends z.ZodTypeAny>(schema: T) => ({ name: 'body', type: 'Body', schema }) as const;
const path = (name: string) => ({ name, type: 'Path', schema: z.string() }) as const;
/** 사진 올리기 본문. 앱이 만든 FormData(파일 이름 포함)를 그대로 보냅니다. */
const imageForm = body(z.instanceof(FormData));
const imageUrl = z.object({ url: z.string() });

/**
 * 쇼핑몰과 어드민이 함께 쓰는 Mock API(@snb/mocks 핸들러) 계약.
 * 경로 인자(:slug 등)는 Zodios가 그대로 끼워 넣으므로, 필요한 곳은 부르는 쪽에서 encodeURIComponent로 감쌉니다.
 */
export const snbApi = makeApi([
  // 상품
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
  // 관세·환율
  { method: 'get', path: '/api/customs-config', alias: 'getCustomsConfig', response: customsConfigSchema },
  {
    method: 'put',
    path: '/api/customs-config',
    alias: 'saveCustomsConfig',
    parameters: [body(customsConfigSchema)],
    response: customsConfigSchema,
  },
  // 주문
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
  // 회원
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
  // 어드민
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

export type SnbApi = typeof snbApi;
