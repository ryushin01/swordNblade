import { SALES_SPAN, salesByPeriod } from './sales';

import type { Order } from '@snb/domain';

// 테스트에 필요한 값만 채운 주문입니다.
const order = (createdAt: string, goods: number, status: Order['status'] = 'paid'): Order => ({
  id: createdAt,
  createdAt,
  status,
  destination: 'KR',
  customer: { name: '김가상', email: 'a@example.com', phone: '010-0000-0000', postalCode: '03000', address: '서울' },
  lines: [],
  paymentMethod: 'card',
  permitConfirmed: false,
  amounts: { goods, shipping: 0, duty: 0, vat: 0, total: goods },
});

// 한국 시간 2026-12-07 12:00입니다.
const NOW = Date.parse('2026-12-07T03:00:00.000Z');

describe('salesByPeriod', () => {
  it('월별: 최근 6개월을 오래된 것부터, 주문이 없는 달은 0으로 돌려준다', () => {
    const buckets = salesByPeriod([order('2026-10-28T09:12:00.000Z', 4_500_000)], 'month', NOW);
    expect(buckets.map((bucket) => bucket.key)).toEqual([
      '2026-07',
      '2026-08',
      '2026-09',
      '2026-10',
      '2026-11',
      '2026-12',
    ]);
    expect(buckets.find((bucket) => bucket.key === '2026-10')).toEqual({
      key: '2026-10',
      revenue: 4_500_000,
      count: 1,
    });
    expect(buckets.find((bucket) => bucket.key === '2026-11')?.revenue).toBe(0);
  });

  it('일별: 최근 14일이고, 날짜는 한국 시간으로 가른다', () => {
    // UTC로는 12월 5일 16:00이지만 한국 시간으로는 12월 6일 01:00입니다.
    const buckets = salesByPeriod([order('2026-12-05T16:00:00.000Z', 1_000_000)], 'day', NOW);
    expect(buckets).toHaveLength(SALES_SPAN.day);
    expect(buckets.at(0)?.key).toBe('2026-11-24');
    expect(buckets.at(-1)?.key).toBe('2026-12-07');
    expect(buckets.find((bucket) => bucket.key === '2026-12-06')?.revenue).toBe(1_000_000);
    expect(buckets.find((bucket) => bucket.key === '2026-12-05')?.revenue).toBe(0);
  });

  it('취소한 주문, 범위 밖의 주문, 날짜를 읽을 수 없는 주문은 세지 않고, 같은 기간의 주문은 더한다', () => {
    const buckets = salesByPeriod(
      [
        order('2026-12-01T00:00:00.000Z', 100),
        order('2026-12-02T00:00:00.000Z', 200),
        order('2026-12-03T00:00:00.000Z', 999, 'cancelled'),
        order('2025-01-01T00:00:00.000Z', 999),
        order('날짜 아님', 999),
      ],
      'month',
      NOW,
    );
    expect(buckets.at(-1)).toEqual({ key: '2026-12', revenue: 300, count: 2 });
    expect(buckets.reduce((sum, bucket) => sum + bucket.revenue, 0)).toBe(300);
  });

  it('해가 바뀌는 달도 달력대로 거슬러 올라간다', () => {
    const january = Date.parse('2027-01-15T03:00:00.000Z');
    expect(salesByPeriod([], 'month', january).map((bucket) => bucket.key)).toEqual([
      '2026-08',
      '2026-09',
      '2026-10',
      '2026-11',
      '2026-12',
      '2027-01',
    ]);
  });
});
