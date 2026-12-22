// 'use client': 검색어 상태와 Mock API 데이터를 다루는 클라이언트 컴포넌트입니다.
'use client';

// 검색어를 기억합니다.
import { useState } from 'react';
// 어드민 안 이동에 쓰는 링크입니다.
import Link from 'next/link';
// 더하기 아이콘입니다.
import { PlusOutlined } from '@ant-design/icons';
// Ant Design의 색 점·버튼·배치·입력·확인 말풍선·표·꼬리표·글자입니다.
import { Badge, Button, Flex, Input, Popconfirm, Table, Tag, Typography } from 'antd';

// 분류·국가·형태 이름표, 할인 상태·판매가 계산, 검색어 정리, 소지 허가 판정 함수와 목록·타입입니다.
import {
  CATEGORY_LABEL,
  COUNTRY_NAME,
  discountStatus,
  formatKRW,
  KIND_LABEL,
  normalizeSearchText,
  priceOf,
  requiresPossessionPermit,
  type Sword,
  SWORD_CATEGORIES,
  SWORD_KINDS,
} from '@snb/domain';
// 대표 사진을 찾는 함수와 도검 부조 SVG입니다.
import { swordCoverPhoto, SwordRelief } from '@snb/sword-art';

// 상품 삭제·목록 훅입니다.
import { useDeleteSword, useSwords } from '@/entities/sword';
// 어드민 공통 설정입니다.
import { SITE } from '@/shared/config';
// 분 단위의 '지금'입니다.
import { useNow } from '@/shared/lib';
// 가로 스크롤 영역입니다.
import { ScrollRegion } from '@/shared/ui';

/**
 * 판매가 칸입니다. 할인 중이면 정가에 줄을 긋고 할인율을 글자로 함께 보여 줍니다.
 */
function PriceCell({ sword, now }: { sword: Sword; now: number }) {
  // 지금 시각의 판매가·정가·할인율입니다.
  const { price, listPrice, rate } = priceOf(sword, now);
  // 아직 시작 전인 할인이 있으면 꺼내 둡니다.
  const scheduled = sword.discount && discountStatus(sword.discount, now) === 'scheduled' ? sword.discount : undefined;
  return (
    <Flex vertical align="flex-end">
      <span>{formatKRW(price)}</span>
      {/* 할인 중: 정가(줄 그음)와 할인율 꼬리표를 보여 줍니다. */}
      {rate > 0 ? (
        <Flex gap={4} align="center">
          <Typography.Text type="secondary" delete>
            {/* 줄 그은 값이 무엇인지 화면 낭독기에 '정가'라고 알려 줍니다. */}
            <span className="sr-only">정가 </span>
            {formatKRW(listPrice)}
          </Typography.Text>
          <Tag style={{ marginInlineEnd: 0 }}>{rate}% 할인</Tag>
        </Flex>
      ) : // 할인 예정: 언제부터 몇 % 할인인지 알립니다.
      scheduled ? (
        <Typography.Text type="secondary">
          {scheduled.startsAt}부터 {scheduled.rate}% 할인 예정
        </Typography.Text>
      ) : null}
    </Flex>
  );
}

/**
 * 상품 목록 화면입니다: 이름으로 찾기, 정렬·거르기가 되는 표, 수정·삭제.
 */
export function ProductsPage() {
  // 상품 목록, 지금 시각, 삭제 요청입니다.
  const { data, isPending } = useSwords();
  const now = useNow();
  const remove = useDeleteSword();
  // 검색어입니다. 글자를 칠 때마다 목록이 바로 걸러지도록 state로 둡니다(제어 입력).
  const [query, setQuery] = useState('');
  // 검색어를 비교하기 좋게 정리합니다(소문자·공백 제거 등).
  const needle = normalizeSearchText(query);
  // 검색어가 있으면 한글·영문·원어 이름 중 하나라도 담고 있는 상품만 남깁니다. 결과를 state에 넣지 않고 렌더할 때마다 계산합니다.
  const swords = needle
    ? data?.filter((sword) =>
        [sword.name, sword.nameEn, sword.nameOriginal].some((name) => normalizeSearchText(name).includes(needle)),
      )
    : data;

  return (
    <>
      <Flex justify="space-between" align="center" wrap gap={12} style={{ marginBottom: 16 }}>
        <Typography.Title level={1} style={{ margin: 0 }}>
          상품
        </Typography.Title>
        {/* href를 주면 antd Button이 a 요소로 렌더됩니다(버튼 안에 링크를 넣지 않음). 일반 링크라 basePath를 직접 붙입니다. */}
        <Button type="primary" href={`${SITE.basePath}/products/new`} icon={<PlusOutlined aria-hidden />}>
          상품 등록
        </Button>
      </Flex>
      <Flex align="center" wrap gap={12} style={{ marginBottom: 16 }}>
        {/* 입력칸의 레이블입니다. htmlFor로 연결합니다. */}
        <label htmlFor="product-search">이름으로 찾기</label>
        <Input
          id="product-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="한글·영문·원어 이름"
          style={{ maxWidth: 320 }}
        />
        {/* 결과 수입니다. role="status"라 걸러질 때마다 화면 낭독기가 읽어 줍니다. */}
        <span role="status">{swords ? `${swords.length}점` : ''}</span>
      </Flex>
      <ScrollRegion label="상품 목록 표">
        <Table<Sword>
          rowKey="id"
          loading={isPending}
          dataSource={swords}

          // 한 쪽에 10줄씩 보여 줍니다.
          pagination={{ pageSize: 10, showSizeChanger: false }}
          columns={[
            {
              // 그림 열의 머리글은 화면 낭독기용으로만 둡니다.
              title: <span className="sr-only">그림</span>,
              key: 'art',
              width: 72,
              // 작은 부조 그림입니다.
              // 사진(폴더 사진이나 올린 사진)이 있으면 대표 사진을, 없으면 부조를 보여 줍니다. 옆 칸의 이름이 같은 내용을 전하므로 장식입니다.
              render: (_, sword) => {
                const cover = swordCoverPhoto(sword, SITE.basePath);
                return cover ? (
                  <picture className="admin-thumb">
                    <img src={cover.thumb} alt="" className="admin-thumb__photo" />
                  </picture>
                ) : (
                  <SwordRelief art={sword.art} pigment={0.8} className="admin-thumb" />
                );
              },
            },
            {
              title: '이름',
              dataIndex: 'name',
              // 한글 순서로 정렬합니다(localeCompare의 'ko').
              sorter: (a, b) => a.name.localeCompare(b.name, 'ko'),
              render: (name: string, sword) => (
                <Flex vertical>
                  <Link href={`/products/${sword.id}`}>{name}</Link>
                  <Typography.Text type="secondary">{sword.nameEn}</Typography.Text>
                </Flex>
              ),
            },
            {
              title: '분류',
              dataIndex: 'category',
              // 머리글의 거르기 메뉴에 넣을 선택지와, 줄이 그 값에 해당하는지 보는 함수입니다.
              filters: SWORD_CATEGORIES.map((value) => ({ text: CATEGORY_LABEL[value], value })),
              onFilter: (value, sword) => sword.category === value,
              render: (category: Sword['category']) => CATEGORY_LABEL[category],
            },
            {
              title: '형태',
              dataIndex: 'kind',
              filters: SWORD_KINDS.map((value) => ({ text: KIND_LABEL[value], value })),
              onFilter: (value, sword) => sword.kind === value,
              render: (kind: Sword['kind']) => KIND_LABEL[kind],
            },
            { title: '출고지', dataIndex: 'origin', render: (origin: Sword['origin']) => COUNTRY_NAME[origin] },
            {
              title: '허가',
              key: 'permit',
              // 소지 허가 대상인지 색 점과 글자로 함께 알립니다.
              render: (_, sword) =>
                requiresPossessionPermit(sword.specs) ? (
                  <Badge color="#ad6800" text="소지허가 대상" />
                ) : (
                  <Badge color="#8c8c8c" text="장식용" />
                ),
            },
            {
              title: '판매가',
              key: 'price',
              align: 'right',
              // 지금 판매가 기준으로 정렬하고, 할인 중·예정으로 거를 수 있습니다.
              sorter: (a, b) => priceOf(a, now).price - priceOf(b, now).price,
              filters: [
                { text: '할인 중', value: 'active' },
                { text: '할인 예정', value: 'scheduled' },
              ],
              onFilter: (value, sword) => !!sword.discount && discountStatus(sword.discount, now) === value,
              render: (_, sword) => <PriceCell sword={sword} now={now} />,
            },
            {
              title: '재고',
              dataIndex: 'stock',
              align: 'right',
              sorter: (a, b) => a.stock - b.stock,
              render: (stock: number) =>
                // 재고가 2점 이하면 '부족'이라고 글자로도 알립니다.
                stock <= 2 ? <Badge color="#a8071a" text={`${stock}점 (부족)`} /> : `${stock}점`,
            },
            {
              title: '관리',
              key: 'actions',
              render: (_, sword) => (
                <Flex gap={8}>
                  {/* 줄마다 같은 글자('수정')라 이름에 상품 이름을 넣어 구분합니다. */}
                  <Link href={`/products/${sword.id}`} aria-label={`${sword.name} 수정`}>
                    수정
                  </Link>
                  {/* 삭제는 되돌릴 수 없으므로 확인 말풍선으로 한 번 더 묻습니다. */}
                  <Popconfirm
                    title={`${sword.name}을(를) 삭제할까요?`}
                    description="삭제하면 쇼핑몰 목록에서 사라집니다."
                    okText="삭제"
                    cancelText="취소"
                    okButtonProps={{ danger: true, loading: remove.isPending }}
                    onConfirm={() => remove.mutate(sword.id)}
                  >
                    <Button type="link" danger size="small" aria-label={`${sword.name} 삭제`} style={{ padding: 0 }}>
                      삭제
                    </Button>
                  </Popconfirm>
                </Flex>
              ),
            },
          ]}
        />
      </ScrollRegion>
    </>
  );
}
