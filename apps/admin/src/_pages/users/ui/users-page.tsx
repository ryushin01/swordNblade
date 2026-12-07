// 'use client': Mock API에서 회원을 받아 그리는 클라이언트 컴포넌트입니다.
'use client';

// 서버 데이터를 읽는 훅입니다.
import { useQuery } from '@tanstack/react-query';
// Ant Design의 표와 글자입니다.
import { Table, Typography } from 'antd';
// 날짜 형식 라이브러리입니다.
import dayjs from 'dayjs';

// API 클라이언트입니다.
import { api } from '@/shared/api';
// 가로 스크롤 영역입니다.
import { ScrollRegion } from '@/shared/ui';

// 어드민이 보는 회원의 타입입니다(비밀번호 해시는 빠져 있음). 타입만 가져옵니다.
import type { AdminUser } from '@snb/mocks';

/**
 * 회원 목록 화면입니다. 쇼핑몰에서 가입한 회원과 주문 수를 보여 줍니다.
 */
export function UsersPage() {
  // 회원 목록을 읽습니다. 이 화면에서만 쓰여 훅을 따로 빼지 않았습니다.
  const { data, isPending } = useQuery({
    queryKey: ['users'],
    queryFn: () => api.getUsers(),
  });

  return (
    <>
      <Typography.Title level={1}>회원</Typography.Title>
      <ScrollRegion label="회원 목록 표">
        <Table<AdminUser>
          rowKey="id"
          loading={isPending}
          dataSource={data}
          // 회원이 없을 때의 문구입니다.
          locale={{ emptyText: '가입한 회원이 없습니다.' }}
          columns={[
            { title: '이름', dataIndex: 'name' },
            { title: '이메일', dataIndex: 'email' },
            {
              title: '가입 일시',
              dataIndex: 'createdAt',
              // 가입 일시를 보기 좋게 바꾸고 최신순으로 정렬해 둡니다.
              render: (value: string) => dayjs(value).format('YYYY-MM-DD HH:mm'),
              sorter: (a, b) => a.createdAt.localeCompare(b.createdAt),
              defaultSortOrder: 'descend',
            },
            {
              title: '주문 수',
              dataIndex: 'orderCount',
              align: 'right',
              // 주문 수로 정렬할 수 있습니다.
              sorter: (a, b) => a.orderCount - b.orderCount,
            },
          ]}
        />
      </ScrollRegion>
    </>
  );
}
