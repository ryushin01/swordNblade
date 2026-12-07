// 상품 수정 화면(/admin/products/상품id)입니다. [id]는 주소에서 상품 번호가 들어가는 자리입니다.
export {
  ProductEditPage as default,
  generateProductEditStaticParams as generateStaticParams,
} from '@/_pages/product-edit';
export const metadata = { title: '상품 수정' };
