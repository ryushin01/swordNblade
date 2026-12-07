// 정적 배포의 자리표시 글자입니다.
import { ROUTE_ID_PLACEHOLDER } from '@/shared/lib';

// 상품 수정 화면의 본체입니다.
import { ProductEditView } from './product-edit-page';

/**
 * 상품 번호는 브라우저 안에서 만들어질 수 있어 미리 알 수 없습니다. 정적 내보내기(STATIC_EXPORT=1)는 자리표시 화면 하나만 만들고,
 * 호스팅의 _redirects가 모든 상품 주소를 그 화면으로 보냅니다(화면이 주소에서 번호를 읽음). Next 서버로 빌드하면 쓰이지 않습니다.
 */
export function generateProductEditStaticParams() {
  return [{ id: ROUTE_ID_PLACEHOLDER }];
}

/**
 * 상품 수정 화면의 서버 쪽 껍데기입니다. 주소의 id를 꺼내 클라이언트 컴포넌트에 넘깁니다.
 */
export async function ProductEditPage({ params }: { params: Promise<{ id: string }> }) {
  // params는 Promise로 옵니다(Next.js 15+).
  const { id } = await params;
  return <ProductEditView id={decodeURIComponent(id)} />;
}
