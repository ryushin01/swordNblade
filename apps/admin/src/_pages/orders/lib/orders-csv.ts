// 주문 목록을 CSV 글로 바꾸는 순수 함수입니다. 브라우저 API를 쓰지 않아 단위 테스트로만 확인합니다.
// 이 화면에서만 쓰므로 페이지 슬라이스에 둡니다(@snb/domain에 두면 쇼핑몰 번들에도 실릴 수 있습니다).
import dayjs from 'dayjs';

import { COUNTRY_NAME, type Order, ORDER_STATUS_LABEL } from '@snb/domain';

// 스프레드시트가 수식으로 실행할 수 있는 첫 글자입니다(CSV 수식 주입).
const FORMULA_START = /^[=+\-@\t\r]/;

/**
 * CSV 한 칸을 만듭니다. 받는 분 이름처럼 고객이 적은 글자가 그대로 들어가므로 수식 주입을 막습니다.
 */
export function csvCell(value: string | number): string {
  // 숫자는 수식이 될 수 없어 그대로 둡니다(금액을 스프레드시트에서 바로 더할 수 있게).
  if (typeof value === 'number') return String(value);
  // 수식 첫 글자로 시작하면 앞에 작은따옴표를 붙여 글자로 읽히게 합니다.
  const safe = FORMULA_START.test(value) ? `'${value}` : value;
  // 쉼표·따옴표·줄바꿈이 있으면 따옴표로 감싸고, 안의 따옴표는 두 번 씁니다(RFC 4180).
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

// 머리 줄입니다. 표에 보이는 열에 금액 내역을 더했습니다.
const HEADER = [
  '주문번호',
  '주문 일시',
  '상태',
  '받는 분',
  '배송 국가',
  '주문 상품',
  '상품 금액',
  '배송비',
  '관세',
  '부가세',
  '결제 금액',
];

/**
 * 주문 목록을 CSV 글로 바꿉니다. 최근 주문이 위에 오고, 금액은 원 단위 숫자 그대로 적습니다.
 */
export function ordersToCsv(orders: readonly Order[]): string {
  const rows = orders
    // 화면 표의 기본 정렬(최신순)과 같게 합니다. ISO 날짜 글자는 글자 비교만으로 시간순이 됩니다.
    .toSorted((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((order) => [
      order.id,
      dayjs(order.createdAt).format('YYYY-MM-DD HH:mm'),
      ORDER_STATUS_LABEL[order.status],
      order.customer.name,
      COUNTRY_NAME[order.destination],
      // 상품 여러 개는 한 칸에 ' / '로 이어 적습니다(쉼표로 이으면 칸이 따옴표로 감싸져 읽기 어렵습니다).
      order.lines.map((line) => `${line.name} × ${line.quantity}`).join(' / '),
      order.amounts.goods,
      order.amounts.shipping,
      order.amounts.duty,
      order.amounts.vat,
      order.amounts.total,
    ]);
  const lines = [HEADER, ...rows].map((row) => row.map(csvCell).join(','));
  // 맨 앞 BOM은 엑셀이 UTF-8 한글을 깨지 않고 읽게 하고, 줄 끝은 CSV 관례대로 CRLF입니다.
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}
