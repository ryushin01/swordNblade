// 'use client': 상품을 받아 폼을 그리는 클라이언트 컴포넌트입니다.
'use client';

// 어드민 안 이동에 쓰는 링크입니다.
import Link from 'next/link';
// Ant Design의 알림 띠·경로 표시·카드·글자입니다.
import { Alert, Breadcrumb, Card, Typography } from 'antd';

// 상품 한 점을 읽는 훅입니다.
import { useSword } from '@/entities/sword';
// 정적 배포에서 주소의 번호를 브라우저에서 읽는 훅입니다.
import { useRouteId } from '@/shared/lib';

// 상품 폼입니다.
import { ProductForm } from './product-form';

/**
 * 경로 표시(상품 > 지금 화면)와 제목입니다. 등록·수정 화면이 함께 씁니다.
 */
function Heading({ title }: { title: string }) {
  return (
    <>
      <Breadcrumb items={[{ title: <Link href="/products">상품</Link> }, { title }]} style={{ marginBottom: 8 }} />
      <Typography.Title level={1}>{title}</Typography.Title>
    </>
  );
}

/**
 * 상품 등록 화면입니다. 빈 폼을 보여 줍니다.
 */
export function ProductCreatePage() {
  return (
    <>
      <Heading title="상품 등록" />
      <ProductForm />
    </>
  );
}

/**
 * 상품 수정 화면의 입구입니다. 정적 내보내기에서는 라우트의 id가 자리표시라 주소에서 상품 번호를 읽습니다(shared/lib의 useRouteId).
 */
export function ProductEditView({ id }: { id: string }) {
  // 실제 상품 번호입니다. 아직 모르면 빈 문자열이라 뼈대를 보여 줍니다.
  const productId = useRouteId(id);
  return productId ? <ProductLoader id={productId} /> : <Card loading />;
}

/**
 * 상품을 받아 폼에 넘깁니다.
 */
function ProductLoader({ id }: { id: string }) {
  const { data, isPending, isError } = useSword(id);
  // 없는 상품이면 알립니다.
  if (isError) return <Alert type="error" showIcon title="상품을 찾을 수 없습니다." />;
  // 받는 중에는 뼈대를 보여 줍니다.
  if (isPending) return <Card loading />;
  return (
    <>
      <Heading title={`${data.name} 수정`} />
      {/* key에 상품 id를 줍니다. 다른 상품으로 바뀌면 폼을 새로 만들어 앞 상품의 입력값이 남지 않습니다. */}
      <ProductForm key={data.id} initial={data} />
    </>
  );
}
