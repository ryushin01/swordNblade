// 'use client': 고른 기간을 state로 들고, 차트를 브라우저에서만 불러옵니다.
'use client';

// 고른 기간과 차트가 다 그려졌는지를 기억합니다.
import { useState } from 'react';
// dynamic: 컴포넌트를 필요할 때 따로 내려받게 하는 Next.js 함수입니다(코드 나누기).
import dynamic from 'next/dynamic';
// Ant Design의 카드, 나뉜 버튼(Segmented), 표입니다.
import { Card, Segmented, Table } from 'antd';

// 금액 표시와 주문 타입입니다.
import { formatKRW, type Order } from '@snb/domain';

// 분 단위의 '지금'입니다. 날짜가 바뀌면 최근 기간도 따라 바뀝니다.
import { useNow } from '@/shared/lib';

// 기간별 매출을 내는 함수와 타입입니다.
import { SALES_SPAN, type SalesBucket, salesByPeriod, type SalesPeriod } from '../model/sales';

/**
 * 막대 차트(@ant-design/charts의 Column)입니다. 차트 라이브러리는 용량이 커서 대시보드의 다른 내용과 함께 받지 않고,
 * 이 카드를 그릴 때 따로 받습니다. 캔버스에 그리는 라이브러리라 서버에서는 그릴 수 없어 ssr을 끕니다.
 */
const Column = dynamic(() => import('@ant-design/charts').then((module) => module.Column), {
  ssr: false,
  // 받는 동안 보여 줄 안내입니다. role="status"라 화면 낭독기가 읽어 줍니다.
  loading: () => <p role="status">차트를 불러오는 중입니다.</p>,
});

// 기간 선택지입니다.
const PERIODS: Array<{ value: SalesPeriod; label: string }> = [
  { value: 'day', label: `일별(최근 ${SALES_SPAN.day}일)` },
  { value: 'month', label: `월별(최근 ${SALES_SPAN.month}개월)` },
];

// 축 글자색입니다(어드민 팔레트의 보조 글자색).
const AXIS_LABEL = '#5c5b56';

// 세로축 눈금은 '만 원' 단위로 줄여 적습니다(17,600,000 → 1,760만).
const inTenThousands = (value: number) => `${Math.round(value / 10_000).toLocaleString('ko-KR')}만`;

/**
 * 기간별 상품 매출 카드입니다. 일별·월별을 고르면 막대 차트와 같은 값을 담은 표가 바뀝니다.
 * 차트는 그림이라 화면 낭독기가 값을 읽을 수 없으므로, 요약을 그림의 이름으로 붙이고 같은 값을 표로도 줍니다(KWCAG 5.1.1).
 */
export function SalesCard({ orders, loading }: { orders: Order[] | undefined; loading: boolean }) {
  // 고른 기간입니다. 시드 주문이 10~11월에 있어 처음에는 월별로 보여 줍니다.
  const [period, setPeriod] = useState<SalesPeriod>('month');
  // 차트가 처음 그려지면 표시를 답니다(기간을 바꿀 때는 차트를 새로 만들지 않고 값만 바꿉니다).
  // 시각 회귀 검사가 이 표시를 기다린 뒤에 화면을 찍습니다.
  const [ready, setReady] = useState(false);
  const now = useNow();
  const buckets = salesByPeriod(orders ?? [], period, now);
  // 보여 주는 기간의 합계입니다.
  const total = buckets.reduce((sum, bucket) => sum + bucket.revenue, 0);
  const periodLabel = PERIODS.find((item) => item.value === period)?.label ?? '';
  // 그림의 이름입니다: 무엇을 보여 주는 차트인지와 합계를 한 문장으로 알립니다.
  const summary = `${periodLabel} 상품 매출 막대 차트. 합계 ${formatKRW(total)}. 기간별 값은 아래 표에 있습니다.`;

  return (
    <Card
      title={<h2 style={{ margin: 0, fontSize: 16 }}>기간별 매출</h2>}
      extra={
        // 나뉜 버튼으로 기간을 고릅니다. 이름(aria-label)이 있어야 화면 낭독기가 무엇을 고르는지 알립니다.
        <Segmented<SalesPeriod> aria-label="매출을 묶는 기간" options={PERIODS} value={period} onChange={setPeriod} />
      }
    >
      {/* role="img"와 aria-label: 캔버스 차트 전체를 "이름 있는 그림 하나"로 읽게 합니다. */}
      <div role="img" aria-label={summary} data-chart-ready={ready ? '' : undefined} style={{ height: 260 }}>
        {loading ? (
          <p role="status">주문을 불러오는 중입니다.</p>
        ) : (
          <Column
            data={buckets}
            // 가로축은 기간, 세로축은 상품 매출입니다.
            xField="key"
            yField="revenue"
            height={260}
            // 막대 색은 어드민의 글자색과 같은 먹색입니다.
            style={{ fill: '#17181a', radiusTopLeft: 6, radiusTopRight: 6, maxWidth: 40 }}
            axis={{
              // 축 글자는 기본값이 옅어 읽기 어려우므로 어드민의 보조 글자색으로 진하게 합니다(흰 바탕 6:1 이상).
              x: { title: false, labelFill: AXIS_LABEL, labelFillOpacity: 1, labelOpacity: 1 },
              y: {
                title: false,
                labelFormatter: inTenThousands,
                labelFill: AXIS_LABEL,
                labelFillOpacity: 1,
                labelOpacity: 1,
              },
            }}
            // 세로축은 0에서 시작합니다. 매출이 모두 0이면 눈금이 '0만'만 되풀이되므로, 그때는 100만 원까지로 잡아 빈 차트로 보이게 합니다.
            scale={{ y: { domainMin: 0, ...(total === 0 ? { domainMax: 1_000_000 } : {}) } }}
            // 마우스를 올리면 보이는 말풍선입니다. 이름과 금액 모양을 정합니다.
            tooltip={{
              items: [{ field: 'revenue', name: '상품 매출', valueFormatter: (value: number) => formatKRW(value) }],
            }}
            // 움직임 없이 바로 그립니다(동작 줄이기 설정과 무관하게 같은 화면).
            animate={false}
            // 다 그려지면 표시를 답니다.
            onReady={() => setReady(true)}
          />
        )}
      </div>
      {/* 차트와 같은 값을 표로도 줍니다. 평소에는 접어 두고, 펼치면 기간별 주문 수와 매출이 보입니다. */}
      <details style={{ marginTop: 12 }}>
        <summary style={{ cursor: 'pointer', minHeight: 44, display: 'flex', alignItems: 'center' }}>
          기간별 매출을 표로 보기
        </summary>
        <Table<SalesBucket>
          rowKey="key"
          size="small"
          dataSource={buckets}
          pagination={false}
          columns={[
            { title: '기간', dataIndex: 'key' },
            { title: '주문 수', dataIndex: 'count', align: 'right', render: (count: number) => `${count}건` },
            { title: '상품 매출', dataIndex: 'revenue', align: 'right', render: (value: number) => formatKRW(value) },
          ]}
        />
      </details>
    </Card>
  );
}
