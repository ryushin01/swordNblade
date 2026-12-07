// zod: 실행 중에 값의 모양을 검사하는 스키마 라이브러리입니다. TypeScript 타입은 빌드하면 사라지지만, 스키마는 실제로 값을 검사합니다.
//
// 이 파일은 Mock API가 주고받는 값의 모양(zod 스키마)을 모은 곳입니다.
// 타입의 원본은 @snb/domain·@snb/mocks이고, 이 스키마가 그 타입과 똑같은지는 type-checks.ts가 타입 검사로 확인합니다.
// 응답을 받을 때 이 스키마로 모양을 검사합니다(contract.ts).
import { z } from 'zod';

// 색은 '#rrggbb' 같은 글자입니다.
const color = z.string();

// 국가 코드입니다. z.enum은 "이 값들 중 하나"를 뜻합니다.
export const countryCodeSchema = z.enum([
  'KR',
  'JP',
  'CN',
  'US',
  'GB',
  'DE',
  'FR',
  'IT',
  'NO',
  'GR',
  'AU',
  'CA',
  'IN',
  'ID',
  'NP',
  'PH',
  'TR',
  'IR',
  'EG',
  'ET',
  'SD',
  'YE',
  'SA',
  'ES',
  'CH',
  'RU',
  'MX',
  'AT',
  'RO',
  'HU',
  'IE',
  'VN',
  'CZ',
  'DK',
  'RW',
  'IQ',
]);

// 통화 코드입니다.
export const currencyCodeSchema = z.enum(['KRW', 'USD', 'JPY', 'CNY', 'GBP', 'EUR', 'AUD', 'CAD']);

// 도검 분류입니다.
export const swordCategorySchema = z.enum([
  'east',
  'west',
  'middle',
  'americas',
  'legend',
  'metal',
  'fantasy',
  'fiction',
]);

// 도검 형태입니다.
const swordKindSchema = z.enum(['straight', 'curved', 'great', 'dagger', 'exotic', 'training']);

// 도검 그림 값입니다. z.object는 객체의 속성별 모양을, .optional()은 "없어도 됨"을 뜻합니다.
const swordArtSchema = z.object({
  blade: z.object({
    length: z.number(),
    width: z.number(),
    curve: z.number(),
    edge: z.enum(['single', 'double']),
    tip: z.enum(['kissaki', 'spear', 'round', 'sickle', 'square', 'clip', 'hook', 'needle', 'fork', 'angled']),
    fuller: z.boolean().optional(),
    ridge: z.boolean().optional(),
    hamon: z.boolean().optional(),
    inscription: z.enum(['stars', 'runes', 'inlay']).optional(),
    wave: z.number().optional(),
    waves: z.number().optional(),
    flare: z.number().optional(),
    bulge: z.number().optional(),
    material: z
      .enum([
        'steel',
        'bronze',
        'wood',
        'bamboo',
        'foam',
        'crystal',
        'mithril',
        'orichalcum',
        'adamantite',
        'damascus',
        'meteoric',
        'hihiirokane',
        'uru',
      ])
      .optional(),
    branches: z.number().optional(),
    color: color.optional(),
    teeth: z.boolean().optional(),
    sleeve: z.object({ length: z.number(), color }).optional(),
    segments: z.number().optional(),
    links: z.number().optional(),
    barrel: z.object({ length: z.number(), color }).optional(),
    holes: z.number().optional(),
    medallion: z
      .object({
        at: z.number(),
        size: z.number(),
        color,
        across: z.number().optional(),
        emblem: z.enum(['hand', 'cross', 'star']).optional(),
      })
      .optional(),
    twin: z.object({ width: z.number(), gap: z.number(), length: z.number().optional() }).optional(),
    keyBit: z.boolean().optional(),
    edgeBand: z.object({ width: z.number(), color }).optional(),
    notches: z.object({ count: z.number(), at: z.number().optional() }).optional(),
  }),
  collar: z.object({ color }).optional(),
  guard: z.object({
    type: z.enum([
      'disc',
      'cross',
      'quillon',
      'jian',
      'block',
      'none',
      'dguard',
      'swept',
      'cup',
      'basket',
      'katar',
      'crescent',
      'ring',
      'ganja',
      'plate',
    ]),
    width: z.number(),
    color,
    accent: color.optional(),
  }),
  grip: z.object({
    length: z.number(),
    color,
    wrap: z.enum(['diamond', 'cord', 'wire', 'leather', 'ribbed', 'helix', 'plain', 'split', 'katar']),
    wrapColor: color.optional(),
    ferrule: z.object({ length: z.number(), color }).optional(),
  }),
  pommel: z.object({
    type: z.enum(['cap', 'wheel', 'lobed', 'ball', 'ring', 'jian', 'gem', 'none', 'crook', 'beak', 'spike']),
    color,
    gem: color.optional(),
  }),
  tassel: color.optional(),
});

// 이야기 한 줄과 번역 글입니다.
const swordStorySchema = z.object({ when: z.string(), text: z.string() });

const swordTranslationSchema = z.object({
  summary: z.string(),
  description: z.string(),
  era: z.string(),
  material: z.string(),
  stories: z.array(swordStorySchema),
});

// 도검 한 점입니다.
export const swordSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  nameOriginal: z.string(),
  nameEn: z.string(),
  category: swordCategorySchema,
  kind: swordKindSchema,
  origin: countryCodeSchema,
  era: z.string(),
  summary: z.string(),
  description: z.string(),
  stories: z.array(swordStorySchema),
  specs: z.object({
    bladeLength: z.number(),
    totalLength: z.number(),
    weight: z.number(),
    material: z.string(),
    edge: z.enum(['sharp', 'blunt']),
  }),
  price: z.number(),
  discount: z.object({ rate: z.number(), startsAt: z.string().optional(), endsAt: z.string().optional() }).optional(),
  stock: z.number(),
  art: swordArtSchema,
  images: z.array(z.object({ url: z.string(), alt: z.string(), altEn: z.string().optional() })).optional(),
  translations: z.object({ en: swordTranslationSchema.optional() }).optional(),
});

/**
 * 어드민 상품 저장 본문입니다. 새 상품은 id가 없습니다. extend는 기존 스키마에 속성을 더하거나 바꿉니다.
 */
export const swordInputSchema = swordSchema.extend({ id: z.string().optional() });

// 주문 상태입니다.
export const orderStatusSchema = z.enum(['paid', 'permit-review', 'preparing', 'shipped', 'delivered', 'cancelled']);

// 받는 분 정보와 결제 수단입니다.
const customerSchema = z.object({
  name: z.string(),
  email: z.string(),
  phone: z.string(),
  postalCode: z.string(),
  address: z.string(),
});

const paymentMethodSchema = z.enum(['card', 'transfer']);

// 주문 한 건입니다.
export const orderSchema = z.object({
  id: z.string(),
  createdAt: z.string(),
  status: orderStatusSchema,
  userId: z.string().optional(),
  accessKey: z.string().optional(),
  destination: countryCodeSchema,
  customer: customerSchema,
  lines: z.array(
    z.object({
      swordId: z.string(),
      name: z.string(),
      nameEn: z.string().optional(),
      origin: countryCodeSchema,
      unitPrice: z.number(),
      listPrice: z.number().optional(),
      quantity: z.number(),
    }),
  ),
  paymentMethod: paymentMethodSchema,
  permitConfirmed: z.boolean(),
  // 상태 변경 이력입니다. 이력을 남기기 전에 만든 주문에는 없어 선택 속성입니다.
  history: z
    .array(z.object({ status: orderStatusSchema, at: z.string(), by: z.enum(['customer', 'admin', 'system']) }))
    .optional(),
  amounts: z.object({
    goods: z.number(),
    shipping: z.number(),
    duty: z.number(),
    vat: z.number(),
    total: z.number(),
  }),
});

// 주문 만들기 요청 본문입니다. expectedTotal은 화면에 보인 결제 금액으로, 서버 계산과 다르면 거절하는 데 씁니다.
export const createOrderBodySchema = z.object({
  destination: countryCodeSchema,
  customer: customerSchema,
  lines: z.array(z.object({ swordId: z.string(), quantity: z.number() })),
  paymentMethod: paymentMethodSchema,
  permitConfirmed: z.boolean(),
  expectedTotal: z.number().optional(),
});

// 회원입니다.
export const userSchema = z.object({
  id: z.string(),
  email: z.string(),
  name: z.string(),
  createdAt: z.string(),
  avatarUrl: z.string().optional(),
});

// 어드민이 보는 회원(주문 수 포함)입니다.
export const adminUserSchema = userSchema.extend({ orderCount: z.number() });

// 가입·로그인 응답(토큰과 회원)과 요청 본문입니다.
export const authResponseSchema = z.object({ token: z.string(), user: userSchema });

export const loginBodySchema = z.object({ email: z.string(), password: z.string() });

export const signupBodySchema = loginBodySchema.extend({ name: z.string() });

// 후기입니다.
export const reviewSchema = z.object({
  id: z.string(),
  swordId: z.string(),
  userId: z.string(),
  authorName: z.string(),
  avatarUrl: z.string().optional(),
  rating: z.number(),
  text: z.string(),
  createdAt: z.string(),
});

// 통화별 금액(환율 표)입니다.
const currencyAmounts = z.object({
  KRW: z.number(),
  USD: z.number(),
  JPY: z.number(),
  CNY: z.number(),
  GBP: z.number(),
  EUR: z.number(),
  AUD: z.number(),
  CAD: z.number(),
});

// 국가별 관세 규칙입니다.
const countryRuleSchema = z.object({
  code: countryCodeSchema,
  name: z.string(),
  currency: currencyCodeSchema,
  dutyRate: z.number(),
  vatRate: z.number(),
  dutyFreeLimit: z.number(),
  vatFreeLimit: z.number(),
  limitCurrency: currencyCodeSchema,
  originLimits: z.partialRecord(countryCodeSchema, z.number()).optional(),
  valuation: z.enum(['CIF', 'FOB']),
  permitNote: z.string(),
  permitNoteEn: z.string().optional(),
});

// 관세 설정 전체입니다.
export const customsConfigSchema = z.object({
  exchangeRates: currencyAmounts,
  shipping: z.object({ domestic: z.number(), international: z.number() }),
  countries: z.array(countryRuleSchema),
  updatedAt: z.string(),
});

// 대시보드 통계입니다.
export const dashboardStatsSchema = z.object({
  swordCount: z.number(),
  lowStock: z.number(),
  orderCount: z.number(),
  revenue: z.number(),
  pendingPermits: z.number(),
});

/**
 * 오류 응답 본문입니다. 모양이 맞지 않으면 빈 값으로 봅니다(error.ts).
 */
export const apiErrorSchema = z.object({
  message: z.string(),
  fields: z.record(z.string(), z.string()).optional(),
  code: z.enum(['price-changed', 'out-of-stock']).optional(),
  total: z.number().optional(),
  swordId: z.string().optional(),
  stock: z.number().optional(),
});

/**
 * 본문 없는 응답(204)입니다. 받은 값과 상관없이 undefined로 돌려줍니다.
 */
export const noContentSchema = z.unknown().transform((): void => undefined);
