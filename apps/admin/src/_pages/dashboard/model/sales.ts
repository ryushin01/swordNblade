// 주문 타입입니다.
import type { Order } from '@snb/domain';

/** 묶는 단위입니다. day: 하루씩, month: 한 달씩. */
export type SalesPeriod = 'day' | 'month';

/** 기간 하나의 매출입니다. */
export interface SalesBucket {
  /** 기간의 이름입니다(일별 'YYYY-MM-DD', 월별 'YYYY-MM'). */
  key: string;
  /** 상품 매출(원)입니다. 대시보드의 '상품 매출'처럼 관세·배송비는 뺍니다. */
  revenue: number;
  /** 주문 수입니다(취소 제외). */
  count: number;
}

/** 기간마다 보여 줄 칸 수입니다(최근 14일, 최근 6개월). */
export const SALES_SPAN: Record<SalesPeriod, number> = { day: 14, month: 6 };

// 한국 시간은 UTC보다 9시간 빠릅니다. 주문번호·할인 기간처럼 매출의 날짜도 브라우저 시간대가 아닌 한국 시간으로 가릅니다.
const KST_OFFSET = 9 * 60 * 60 * 1000;

/** 어떤 시각(밀리초)이 한국 시간으로 며칠인지 'YYYY-MM-DD'로 돌려줍니다. */
const kstDate = (time: number) => new Date(time + KST_OFFSET).toISOString().slice(0, 10);

/**
 * 지금(now)에서 거꾸로 세어 최근 기간들의 이름을 오래된 것부터 만듭니다.
 * 주문이 없는 기간도 0원으로 보여야 "그날은 팔리지 않았다"가 드러나므로, 주문에서가 아니라 달력에서 만듭니다.
 */
function recentKeys(period: SalesPeriod, now: number): string[] {
  const span = SALES_SPAN[period];
  // 한국 시간 기준의 오늘을 UTC 필드로 다루는 Date입니다(시간대 변환을 한 번만 하려는 것).
  const today = new Date(now + KST_OFFSET);
  return Array.from({ length: span }, (_, index) => {
    // 가장 오래된 칸이 index 0이 되도록 뒤에서부터 셉니다.
    const back = span - 1 - index;
    if (period === 'day') return kstDate(now - back * 24 * 60 * 60 * 1000);
    // 월은 길이가 달라 밀리초로 빼지 않고 "몇 달 전"을 달력으로 구합니다. Date.UTC는 월이 음수여도 앞 해로 넘겨 줍니다.
    return new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - back, 1)).toISOString().slice(0, 7);
  });
}

/**
 * 주문을 기간별로 묶어 매출과 주문 수를 냅니다. 취소한 주문은 세지 않습니다(대시보드 통계와 같은 기준).
 * 최근 기간(일별 14일, 월별 6개월)만, 오래된 것부터 돌려줍니다.
 */
export function salesByPeriod(orders: Order[], period: SalesPeriod, now: number): SalesBucket[] {
  // 기간 이름 → 그 기간의 합계입니다. Map은 넣은 순서를 지킵니다.
  const buckets = new Map<string, SalesBucket>(
    recentKeys(period, now).map((key) => [key, { key, revenue: 0, count: 0 }]),
  );
  for (const order of orders) {
    if (order.status === 'cancelled') continue;
    const time = Date.parse(order.createdAt);
    // 날짜를 읽을 수 없는 주문은 건너뜁니다.
    if (Number.isNaN(time)) continue;
    const date = kstDate(time);
    // 월별이면 'YYYY-MM'까지만 씁니다.
    const bucket = buckets.get(period === 'day' ? date : date.slice(0, 7));
    // 보여 주는 범위 밖의 주문은 세지 않습니다.
    if (!bucket) continue;
    bucket.revenue += order.amounts.goods;
    bucket.count += 1;
  }
  return [...buckets.values()];
}
