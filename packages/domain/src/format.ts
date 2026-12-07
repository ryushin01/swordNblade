// 통화 코드와 언어의 타입입니다.
import type { CurrencyCode, Locale } from './types';

// 우리 언어 코드(ko·en)를 브라우저의 지역 코드로 바꾸는 표입니다.
const INTL_LOCALE: Record<Locale, string> = { ko: 'ko-KR', en: 'en-US' };

// 숫자 형식 도구(Intl.NumberFormat)를 한 번 만들어 다시 쓰기 위한 보관함입니다.
// Intl.NumberFormat을 만드는 일은 비싼 편인데, 목록 화면은 가격을 수십 번 그립니다. 같은 설정이면 만들어 둔 것을 꺼내 씁니다.
const formatters = new Map<string, Intl.NumberFormat>();

/** 지역과 옵션이 같은 숫자 형식 도구를 한 번만 만들어 돌려줍니다(메모이제이션). */
function numberFormat(locale: string, options: Intl.NumberFormatOptions = {}): Intl.NumberFormat {
  // 지역과 옵션을 이어 붙인 글자를 보관함의 열쇠로 씁니다.
  const key = `${locale}|${JSON.stringify(options)}`;
  // 이미 만들어 둔 것이 있는지 찾습니다.
  let formatter = formatters.get(key);
  if (!formatter) {
    // 없으면 지금 만들어 보관합니다.
    formatter = new Intl.NumberFormat(locale, options);
    formatters.set(key, formatter);
  }
  return formatter;
}

/**
 * 원화 금액을 글자로 바꿉니다. ko: 1,234,000원 · en: ₩1,234,000
 */
export function formatKRW(value: number, locale: Locale = 'ko'): string {
  // 원 단위 아래는 반올림합니다.
  const rounded = Math.round(value);
  // 한국어는 숫자 뒤에 '원'을 붙입니다.
  if (locale === 'ko') return `${numberFormat('ko-KR').format(rounded)}원`;
  // 영어는 통화 형식(₩)으로 적습니다.
  return numberFormat(INTL_LOCALE[locale], { style: 'currency', currency: 'KRW' }).format(rounded);
}

/**
 * 금액을 그 통화의 형식으로 바꿉니다(예: US$1,234.56).
 */
export function formatCurrency(value: number, currency: CurrencyCode, locale: Locale = 'ko'): string {
  // 원화는 원화 전용 형식을 씁니다.
  if (currency === 'KRW') return formatKRW(value, locale);
  return numberFormat(INTL_LOCALE[locale], {
    style: 'currency',
    currency,
    // 엔화는 소수점 아래를 쓰지 않고, 그 밖의 통화는 둘째 자리까지 씁니다.
    maximumFractionDigits: currency === 'JPY' ? 0 : 2,
  }).format(value);
}

/**
 * 비율(0~1)을 퍼센트 글자로 바꿉니다. 0.08 → "8%"
 */
export const formatPercent = (rate: number, locale: Locale = 'ko'): string =>
  `${numberFormat(INTL_LOCALE[locale], { maximumFractionDigits: 1 }).format(rate * 100)}%`;

/**
 * 길이(mm)를 cm 글자로 바꿉니다. 710 → "71 cm"
 */
export const formatLength = (mm: number, locale: Locale = 'ko'): string =>
  `${numberFormat(INTL_LOCALE[locale], { maximumFractionDigits: 1 }).format(mm / 10)} cm`;

/**
 * 무게(g)를 글자로 바꿉니다. 1kg 이상이면 kg으로 적습니다. 1200 → "1.2 kg"
 */
export const formatWeight = (g: number, locale: Locale = 'ko'): string =>
  g >= 1000
    ? `${numberFormat(INTL_LOCALE[locale], { maximumFractionDigits: 2 }).format(g / 1000)} kg`
    : `${numberFormat(INTL_LOCALE[locale]).format(g)} g`;
