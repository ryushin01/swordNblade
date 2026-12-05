'use client';

import Link from 'next/link';
import { Alert, Breadcrumb, Card, Typography } from 'antd';

import { useSword } from '@/entities/sword';
import { useRouteId } from '@/shared/lib';

import { ProductForm } from './product-form';

function Heading({ title }: { title: string }) {
  return (
    <>
      <Breadcrumb items={[{ title: <Link href="/products">상품</Link> }, { title }]} style={{ marginBottom: 8 }} />
      <Typography.Title level={1}>{title}</Typography.Title>
    </>
  );
}

export function ProductCreatePage() {
  return (
    <>
      <Heading title="상품 등록" />
      <ProductForm />
    </>
  );
}

/** 정적 내보내기에서는 라우트의 id가 자리표시라 주소에서 상품 번호를 읽습니다(shared/lib의 useRouteId). */
export function ProductEditView({ id }: { id: string }) {
  const productId = useRouteId(id);
  return productId ? <ProductLoader id={productId} /> : <Card loading />;
}

function ProductLoader({ id }: { id: string }) {
  const { data, isPending, isError } = useSword(id);
  if (isError) return <Alert type="error" showIcon title="상품을 찾을 수 없습니다." />;
  if (isPending) return <Card loading />;
  return (
    <>
      <Heading title={`${data.name} 수정`} />
      <ProductForm key={data.id} initial={data} />
    </>
  );
}
