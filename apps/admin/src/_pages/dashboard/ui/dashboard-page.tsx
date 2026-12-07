// 'use client': Mock API에서 데이터를 받아 그리는 클라이언트 컴포넌트입니다.
'use client';

// 어드민 안 이동에 쓰는 Next.js 링크입니다.
import Link from 'next/link';
// Ant Design 컴포넌트입니다: 알림 띠, 카드, 격자(Row·Col), 숫자 통계, 표, 글자.
import { Alert, Card, Col, Row, Statistic, Table, Typography } from 'antd';

// 국가 이름표·금액 형식 함수와 타입입니다.
import { COUNTRY_NAME, formatKRW, type Order, type Sword } from '@snb/domain';

// 주문 상태 표시와 주문 목록 훅입니다.
import { OrderStatusTag, useOrders } from '@/entities/order';
// 상품 목록 훅입니다.
import { useSwords } from '@/entities/sword';
// 가로 스크롤 영역입니다.
import { ScrollRegion } from '@/shared/ui';

// 통계 훅입니다.
import { useStats } from '../api/stats';
// 기간별 매출 카드입니다(차트는 이 카드가 따로 내려받습니다).
import { SalesCard } from './sales-card';

/**
 * 대시보드입니다: 위에 숫자 통계 다섯 칸, 아래에 최근 주문과 재고 부족 상품.
 */
export function DashboardPage() {
  // 통계·주문·상품을 각각 읽습니다. 세 요청은 서로 기다리지 않고 동시에 나갑니다.
  const stats = useStats();
  const orders = useOrders();
  const swords = useSwords();
  // 재고가 2점 이하인 상품입니다. 데이터가 아직 없으면 빈 배열로 봅니다.
  const lowStock = (swords.data ?? []).filter((sword) => sword.stock <= 2);

  return (
    <>
      {/* 화면의 제목(h1)입니다. */}
      <Typography.Title level={1}>대시보드</Typography.Title>
      {/* 통계를 받지 못했으면 알립니다. */}
      {stats.isError ? (
        <Alert type="error" title="통계를 불러오지 못했습니다." showIcon style={{ marginBottom: 16 }} />
      ) : null}
      {/* gutter: 칸 사이 간격(가로·세로 16px)입니다. */}
      <Row gutter={[16, 16]}>
        {/* 통계 칸의 내용을 배열로 두고 돌며 그립니다. 칸을 더하거나 순서를 바꾸기 쉽습니다. */}
        {[
          { title: '판매 중인 상품', value: stats.data?.swordCount, suffix: '종' },
          { title: '재고 2점 이하', value: stats.data?.lowStock, suffix: '종' },
          { title: '주문(취소 제외)', value: stats.data?.orderCount, suffix: '건' },
          { title: '허가 확인 대기', value: stats.data?.pendingPermits, suffix: '건' },
          { title: '상품 매출', value: stats.data?.revenue, suffix: '원', wide: true },
        ].map((item) => (
          // 화면 폭에 따라 칸 너비를 바꿉니다(24가 한 줄 전체). xs: 한 줄에 하나, sm: 둘, xl: 여섯 칸 중 하나(매출은 넓게).
          <Col key={item.title} xs={24} sm={12} xl={item.wide ? 8 : 4}>
            <Card variant="outlined">
              {/* 받는 중에는 뼈대(loading)를 보여 주고, 값이 없으면 0으로 둡니다. */}
              <Statistic title={item.title} value={item.value ?? 0} suffix={item.suffix} loading={stats.isPending} />
            </Card>
          </Col>
        ))}
      </Row>

      {/* 기간별 매출: 주문 목록에서 일별·월별 상품 매출을 계산해 막대 차트와 표로 보여 줍니다. */}
      <div style={{ marginTop: 16 }}>
        <SalesCard orders={orders.data} loading={orders.isPending} />
      </div>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} xl={14}>
          <Card
            // 카드 제목은 문서 구조에 맞게 <h2>로 넣습니다.
            title={<h2 style={{ margin: 0, fontSize: 16 }}>최근 주문</h2>}
            extra={<Link href="/orders">전체 보기</Link>}
          >
            {/* 표가 넓어 좁은 화면에서는 가로로 스크롤합니다. */}
            <ScrollRegion label="최근 주문 표">
              {/* Table<Order>: 줄의 자료 타입을 알려 줍니다. rowKey는 줄을 구분하는 고유 속성입니다. */}
              <Table<Order>
                rowKey="id"
                size="small"
                loading={orders.isPending}
                // 최근 5건만 보여 줍니다.
                dataSource={(orders.data ?? []).slice(0, 5)}
                pagination={false}

                // 열 정의입니다. dataIndex는 줄에서 꺼낼 속성이고(배열이면 안쪽 속성), render는 그 값을 어떻게 보여 줄지입니다.
                columns={[
                  { title: '주문번호', dataIndex: 'id' },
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
                    title: '상태',
                    dataIndex: 'status',
                    render: (status: Order['status']) => <OrderStatusTag status={status} />,
                  },
                ]}
              />
            </ScrollRegion>
          </Card>
        </Col>
        <Col xs={24} xl={10}>
          <Card
            // 재고 부족 상품 표입니다.
            title={<h2 style={{ margin: 0, fontSize: 16 }}>재고 부족</h2>}
            extra={<Link href="/products">상품 관리</Link>}
          >
            <Table<Sword>
              rowKey="id"
              size="small"
              loading={swords.isPending}
              dataSource={lowStock}
              pagination={false}
              // 줄이 없을 때 보여 줄 문구입니다.
              locale={{ emptyText: '재고가 부족한 상품이 없습니다.' }}
              columns={[
                {
                  title: '상품',
                  dataIndex: 'name',
                  // 상품 이름은 수정 화면으로 가는 링크입니다.
                  render: (name: string, sword) => <Link href={`/products/${sword.id}`}>{name}</Link>,
                },
                { title: '재고', dataIndex: 'stock', align: 'right', render: (stock: number) => `${stock}점` },
              ]}
            />
          </Card>
        </Col>
      </Row>
    </>
  );
}
