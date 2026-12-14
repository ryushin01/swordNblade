// 주문 CSV 변환 함수의 단위 테스트입니다.
import { describe, expect, it } from 'vitest';

import { csvCell, ordersToCsv } from './orders-csv';

import type { Order } from '@snb/domain';

// 테스트용 주문을 만듭니다. 바꾸고 싶은 값만 넘깁니다.
const order = (overrides: Partial<Order>): Order => ({
  id: 'SNB-20261201-0001',
  createdAt: '2026-12-01T10:00:00',
  status: 'paid',
  destination: 'KR',
  customer: { name: '홍길동', email: 'a@example.com', phone: '010-0000-0000', postalCode: '00000', address: '서울' },
  lines: [{ swordId: 's1', name: '장검', quantity: 2, unitPrice: 1000, origin: 'KR' }],
  paymentMethod: 'card',
  permitConfirmed: false,
  amounts: { goods: 2000, shipping: 300, duty: 0, vat: 200, total: 2500 },
  ...overrides,
});

describe('csvCell', () => {
  it('쉼표·따옴표·줄바꿈이 있으면 따옴표로 감싸고 따옴표는 두 번 쓴다', () => {
    expect(csvCell('검, "명검"')).toBe('"검, ""명검"""');
  });

  it('수식으로 읽힐 수 있는 글자로 시작하면 앞에 작은따옴표를 붙인다', () => {
    expect(csvCell('=HYPERLINK("http://x")')).toBe(`"'=HYPERLINK(""http://x"")"`);
    expect(csvCell('+82-10')).toBe(`'+82-10`);
    expect(csvCell('@name')).toBe(`'@name`);
  });

  it('숫자는 그대로 둔다', () => {
    expect(csvCell(-500)).toBe('-500');
  });
});

describe('ordersToCsv', () => {
  it('BOM과 머리 줄로 시작하고, 주문마다 한 줄을 최신순으로 적는다', () => {
    const csv = ordersToCsv([
      order({ id: 'OLD', createdAt: '2026-11-01T09:00:00' }),
      order({ id: 'NEW', createdAt: '2026-12-02T09:00:00', status: 'shipped' }),
    ]);
    expect(csv.startsWith('\uFEFF주문번호,주문 일시,상태,받는 분,배송 국가,주문 상품,')).toBe(true);
    const rows = csv.trim().split('\r\n').slice(1);
    expect(rows.map((row) => row.split(',')[0])).toEqual(['NEW', 'OLD']);
    expect(rows[1]).toBe('OLD,2026-11-01 09:00,결제 완료,홍길동,대한민국,장검 × 2,2000,300,0,200,2500');
  });

  it('고객이 적은 이름이 수식이어도 실행되지 않게 막는다', () => {
    const csv = ordersToCsv([order({ customer: { ...order({}).customer, name: '=1+1' } })]);
    expect(csv).toContain(`,'=1+1,`);
  });
});
