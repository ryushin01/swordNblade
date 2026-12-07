// 한국어 이름표들입니다.
import {
  CATEGORY_LABEL,
  CATEGORY_LABEL_EN,
  COUNTRY_NAME,
  KIND_LABEL,
  KIND_LABEL_EN,
  ORDER_STATUS_LABEL,
} from './constants';

// 타입만 가져옵니다.
import type {
  CountryCode,
  CountryRule,
  Locale,
  OrderStatus,
  Sword,
  SwordCategory,
  SwordKind,
  SwordTranslation,
} from './types';

// 지원하는 언어입니다.
export const LOCALES: Locale[] = ['ko', 'en'];

// 국가의 영어 이름입니다.
export const COUNTRY_NAME_EN: Record<CountryCode, string> = {
  KR: 'South Korea',
  JP: 'Japan',
  CN: 'China',
  US: 'United States',
  GB: 'United Kingdom',
  DE: 'Germany',
  FR: 'France',
  IT: 'Italy',
  NO: 'Norway',
  GR: 'Greece',
  AU: 'Australia',
  CA: 'Canada',
  IN: 'India',
  ID: 'Indonesia',
  NP: 'Nepal',
  PH: 'Philippines',
  TR: 'Türkiye',
  IR: 'Iran',
  EG: 'Egypt',
  ET: 'Ethiopia',
  SD: 'Sudan',
  YE: 'Yemen',
  SA: 'Saudi Arabia',
  ES: 'Spain',
  CH: 'Switzerland',
  RU: 'Russia',
  MX: 'Mexico',
  AT: 'Austria',
  RO: 'Romania',
  HU: 'Hungary',
  IE: 'Ireland',
  VN: 'Vietnam',
  CZ: 'Czechia',
  DK: 'Denmark',
  RW: 'Rwanda',
  IQ: 'Iraq',
};

// 주문 상태의 영어 이름입니다.
export const ORDER_STATUS_LABEL_EN: Record<OrderStatus, string> = {
  paid: 'Paid',
  'permit-review': 'Checking permit',
  preparing: 'Preparing',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

// 아래 함수들은 코드(국가·분류·형태·상태)를 화면 언어의 이름으로 바꿉니다.
export const countryName = (code: CountryCode, locale: Locale): string =>
  locale === 'en' ? COUNTRY_NAME_EN[code] : COUNTRY_NAME[code];

export const categoryLabel = (category: SwordCategory, locale: Locale): string =>
  locale === 'en' ? CATEGORY_LABEL_EN[category] : CATEGORY_LABEL[category];

export const kindLabel = (kind: SwordKind, locale: Locale): string =>
  locale === 'en' ? KIND_LABEL_EN[kind] : KIND_LABEL[kind];

export const orderStatusLabel = (status: OrderStatus, locale: Locale): string =>
  locale === 'en' ? ORDER_STATUS_LABEL_EN[status] : ORDER_STATUS_LABEL[status];

// 소지·통관 안내문을 화면 언어로 고릅니다. 영어 문구가 없으면 한국어 문구를 씁니다.
export const permitNote = (rule: CountryRule, locale: Locale): string =>
  locale === 'en' ? (rule.permitNoteEn ?? rule.permitNote) : rule.permitNote;

/**
 * 도검의 이름·설명·이야기를 고른 언어로 바꿔 돌려줍니다.
 * 번역이 없으면(어드민에서 새로 만든 도검 등) fallback을 쓰고, 그것도 없으면 한국어 원문을 둡니다.
 */
export function localizeSword(sword: Sword, locale: Locale, fallback?: SwordTranslation): Sword {
  // 한국어면 그대로입니다.
  if (locale === 'ko') return sword;
  // 도검에 담긴 번역을 먼저 찾습니다.
  const translation = sword.translations?.[locale] ?? fallback;
  return {
    ...sword,
    // 이름은 영문 이름으로 바꿉니다.
    name: sword.nameEn,
    // 번역이 있으면 글과 재질을 번역으로 덮어씁니다. 없으면 아무것도 덮지 않습니다.
    ...(translation
      ? {
          summary: translation.summary,
          description: translation.description,
          era: translation.era,
          stories: translation.stories,
          specs: { ...sword.specs, material: translation.material },
        }
      : {}),
  };
}
