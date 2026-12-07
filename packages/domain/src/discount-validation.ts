// 할인 타입입니다.
import type { SwordDiscount } from './discount';

// 허용하는 할인율의 범위(%)입니다.
export const MIN_DISCOUNT_RATE = 1;
export const MAX_DISCOUNT_RATE = 90;

// YYYY-MM-DD 모양인지 보는 정규식입니다.
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * 달력에 있는 날짜인지 봅니다. Date.parse는 2027-02-30을 3월 2일로 넘겨 받아 주므로 연·월·일을 되짚어 확인합니다.
 */
const isCalendarDate = (value: string): boolean => {
  if (!DATE.test(value)) return false;
  // 연·월·일을 숫자로 나눕니다.
  const [year, month, day] = value.split('-').map(Number) as [number, number, number];
  // 그 값으로 날짜를 만들어 보고,
  const date = new Date(Date.UTC(year, month - 1, day));
  // 만든 날짜의 연·월·일이 입력과 같아야 실제로 있는 날짜입니다.
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
};

/**
 * 할인 값을 검사합니다. 맞지 않으면 고치는 방법을 담은 문구를, 맞으면 null을 돌려줍니다.
 * Mock 서버가 어드민의 저장 요청을 받을 때 씁니다(외부 입력이라 unknown으로 받음).
 */
export function validateDiscount(value: unknown): string | null {
  if (typeof value !== 'object' || value === null) return '할인 정보가 맞지 않습니다.';
  const { rate, startsAt, endsAt } = value as Partial<Record<keyof SwordDiscount, unknown>>;
  // 할인율은 범위 안의 정수여야 합니다.
  if (!Number.isInteger(rate) || (rate as number) < MIN_DISCOUNT_RATE || (rate as number) > MAX_DISCOUNT_RATE) {
    return `할인율은 ${MIN_DISCOUNT_RATE}~${MAX_DISCOUNT_RATE} 사이의 정수로 입력해 주세요.`;
  }
  // 시작일·종료일은 있으면 실제 날짜여야 합니다.
  for (const date of [startsAt, endsAt]) {
    if (date !== undefined && (typeof date !== 'string' || !isCalendarDate(date))) {
      return '할인 기간은 YYYY-MM-DD 형식의 날짜로 입력해 주세요.';
    }
  }
  // 종료일이 시작일보다 앞서면 안 됩니다. YYYY-MM-DD는 글자 비교만으로 날짜 순서가 맞습니다.
  if (typeof startsAt === 'string' && typeof endsAt === 'string' && endsAt < startsAt) {
    return '할인 종료일을 시작일과 같거나 뒤로 정해 주세요.';
  }
  return null;
}
