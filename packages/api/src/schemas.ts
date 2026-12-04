import { z } from 'zod';

/**
 * Mock API가 주고받는 값의 모양(zod 스키마).
 * 타입의 원본은 @snb/domain·@snb/mocks이고, 이 스키마가 그 타입과 똑같은지는 type-checks.ts가 타입 검사로 확인합니다.
 * 응답을 받을 때 이 스키마로 모양을 검사합니다(contract.ts).
 */

const color = z.string();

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

export const currencyCodeSchema = z.enum(['KRW', 'USD', 'JPY', 'CNY', 'GBP', 'EUR', 'AUD', 'CAD']);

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

const swordKindSchema = z.enum(['straight', 'curved', 'great', 'dagger', 'exotic', 'training']);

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

const swordStorySchema = z.object({ when: z.string(), text: z.string() });

const swordTranslationSchema = z.object({
  summary: z.string(),
  description: z.string(),
  era: z.string(),
  material: z.string(),
  stories: z.array(swordStorySchema),
});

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

/** 어드민 상품 저장 본문. 새 상품은 id가 없습니다. */
export const swordInputSchema = swordSchema.extend({ id: z.string().optional() });

export const orderStatusSchema = z.enum(['paid', 'permit-review', 'preparing', 'shipped', 'delivered', 'cancelled']);

const customerSchema = z.object({
  name: z.string(),
  email: z.string(),
  phone: z.string(),
  postalCode: z.string(),
  address: z.string(),
});

const paymentMethodSchema = z.enum(['card', 'transfer']);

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
  amounts: z.object({
    goods: z.number(),
    shipping: z.number(),
    duty: z.number(),
    vat: z.number(),
    total: z.number(),
  }),
});

export const createOrderBodySchema = z.object({
  destination: countryCodeSchema,
  customer: customerSchema,
  lines: z.array(z.object({ swordId: z.string(), quantity: z.number() })),
  paymentMethod: paymentMethodSchema,
  permitConfirmed: z.boolean(),
  expectedTotal: z.number().optional(),
});

export const userSchema = z.object({
  id: z.string(),
  email: z.string(),
  name: z.string(),
  createdAt: z.string(),
  avatarUrl: z.string().optional(),
});

export const adminUserSchema = userSchema.extend({ orderCount: z.number() });

export const authResponseSchema = z.object({ token: z.string(), user: userSchema });

export const loginBodySchema = z.object({ email: z.string(), password: z.string() });

export const signupBodySchema = loginBodySchema.extend({ name: z.string() });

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

export const customsConfigSchema = z.object({
  exchangeRates: currencyAmounts,
  shipping: z.object({ domestic: z.number(), international: z.number() }),
  countries: z.array(countryRuleSchema),
  updatedAt: z.string(),
});

export const dashboardStatsSchema = z.object({
  swordCount: z.number(),
  lowStock: z.number(),
  orderCount: z.number(),
  revenue: z.number(),
  pendingPermits: z.number(),
});

/** 오류 응답 본문. 모양이 맞지 않으면 빈 값으로 봅니다(error.ts). */
export const apiErrorSchema = z.object({
  message: z.string(),
  fields: z.record(z.string(), z.string()).optional(),
  code: z.enum(['price-changed', 'out-of-stock']).optional(),
  total: z.number().optional(),
  swordId: z.string().optional(),
  stock: z.number().optional(),
});

/** 본문 없는 응답(204). 받은 값과 상관없이 undefined로 돌려줍니다. */
export const noContentSchema = z.unknown().transform((): void => undefined);
