// 'use client': Mock API에서 주문을 받아 그리는 클라이언트 컴포넌트입니다.
'use client';

// Ant Design의 설명 목록·셀렉트·표·글자입니다.
import { Descriptions, Select, Table, Typography } from 'antd';
// 날짜를 원하는 형식의 글자로 바꾸는 라이브러리입니다.
import dayjs from 'dayjs';

// 국가 이름표·금액 형식·주문 상태 이름표와 타입입니다.
import { COUNTRY_NAME, formatKRW, type Order, ORDER_STATUS_LABEL, type OrderStatus } from '@snb/domain';

// 주문 상태 표시, 주문 목록 훅, 상태 변경 훅입니다.
import { OrderStatusTag, useOrders, useUpdateOrderStatus } from '@/entities/order';
// 가로 스크롤 영역입니다.
import { ScrollRegion } from '@/shared/ui';

// 상태 변경 이력을 그리는 컴포넌트입니다(이 화면에서만 써서 페이지 슬라이스에 둡니다).
import { OrderHistory } from './order-history';

// 주문 상태 목록입니다. 이름표 객체의 키에서 뽑아, 상태가 늘어도 따로 고칠 곳이 없습니다.
const STATUSES = Object.keys(ORDER_STATUS_LABEL) as OrderStatus[];

/**
 * 주문 관리 화면입니다: 주문 목록 표, 줄을 펼치면 상세, 줄마다 상태 변경 셀렉트.
 */
export function OrdersPage() {
  // 주문 목록과 상태 변경 요청입니다.
  const { data, isPending } = useOrders();
  const update = useUpdateOrderStatus();

  return (
    <>
      <Typography.Title level={1}>주문</Typography.Title>
      <ScrollRegion label="주문 목록 표">
        <Table<Order>
          rowKey="id"
          loading={isPending}
          dataSource={data}

          // 줄을 펼쳤을 때 보여 줄 상세입니다.
          expandable={{
            expandedRowRender: (order) => (
              <Descriptions size="small" column={{ xs: 1, md: 2 }} bordered>
                <Descriptions.Item label="주문 상품">
                  {/* 주문 상품을 '이름 × 수량 (출고지, 할인 내역)' 형식으로 이어 붙입니다. */}
                  {order.lines
                    .map(
                      (line) =>
                        `${line.name} × ${line.quantity} (${COUNTRY_NAME[line.origin]} 출고${
                          // 주문 당시 정가가 남아 있으면 할인 내역을 덧붙입니다.
                          line.listPrice
                            ? `, 정가 ${formatKRW(line.listPrice)}에서 할인한 ${formatKRW(line.unitPrice)}`
                            : ''
                        })`,
                    )
                    .join(', ')}
                </Descriptions.Item>
                <Descriptions.Item label="배송지">
                  ({order.customer.postalCode}) {order.customer.address}
                </Descriptions.Item>
                <Descriptions.Item label="연락처">
                  {order.customer.phone} · {order.customer.email}
                </Descriptions.Item>
                <Descriptions.Item label="허가 확인">
                  {order.permitConfirmed ? '고객 확인함' : '해당 없음'}
                </Descriptions.Item>
                <Descriptions.Item label="금액 내역">
                  상품 {formatKRW(order.amounts.goods)} · 배송 {formatKRW(order.amounts.shipping)} · 관세{' '}
                  {formatKRW(order.amounts.duty)} · 부가세 {formatKRW(order.amounts.vat)}
                </Descriptions.Item>
                {/* 상태 변경 이력: 누가 언제 어떤 상태로 바꿨는지 오래된 것부터 보여 줍니다. */}
                <Descriptions.Item label="상태 변경 이력">
                  <OrderHistory order={order} />
                </Descriptions.Item>
              </Descriptions>
            ),
          }}
          columns={[
            { title: '주문번호', dataIndex: 'id' },
            // 주문 일시: 보기 좋은 형식으로 바꾸고, 최신순으로 정렬해 둡니다. ISO 날짜 글자는 글자 비교만으로도 시간순이 됩니다.
            {
              title: '주문 일시',
              dataIndex: 'createdAt',
              render: (value: string) => dayjs(value).format('YYYY-MM-DD HH:mm'),
              sorter: (a, b) => a.createdAt.localeCompare(b.createdAt),
              defaultSortOrder: 'descend',
            },
            { title: '받는 분', dataIndex: ['customer', 'name'] },
            {
              title: '배송 국가',
              dataIndex: 'destination',
              render: (code: Order['destination']) => COUNTRY_NAME[code],
            },
            {
              title: '결제 금액',
              dataIndex: ['amounts', 'total'],
              align: 'right',
              render: (value: number) => formatKRW(value),
            },
            {
              // 상태 열: 머리글의 거르기 메뉴로 상태별로 볼 수 있습니다.
              title: '상태',
              dataIndex: 'status',
              filters: STATUSES.map((value) => ({ text: ORDER_STATUS_LABEL[value], value })),
              onFilter: (value, order) => order.status === value,
              render: (status: OrderStatus) => <OrderStatusTag status={status} />,
            },
            // 상태 변경 열입니다.
            {
              title: '상태 변경',
              key: 'change',
              render: (_, order) => (
                <Select<OrderStatus>
                  // 줄마다 같은 모양의 셀렉트가 있으므로, 어느 주문의 것인지 이름에 주문번호를 넣습니다.
                  aria-label={`${order.id} 주문 상태`}
                  value={order.status}
                  style={{ width: 140 }}
                  // 요청 중에는 모든 셀렉트를 잠급니다(연달아 바꾸다 꼬이지 않게).
                  disabled={update.isPending}
                  options={STATUSES.map((value) => ({ value, label: ORDER_STATUS_LABEL[value] }))}
                  // 고르면 바로 저장합니다. 성공하면 목록을 새로 받습니다.
                  onChange={(status) => update.mutate({ id: order.id, status })}
                />
              ),
            },
          ]}
        />
      </ScrollRegion>
    </>
  );
}
