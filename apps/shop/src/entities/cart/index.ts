// entities/cart(장바구니)의 공개 API입니다. entities 층은 "도메인 개념 하나"(장바구니·주문·회원·도검)를 담는 층입니다.
//
// MAX_QUANTITY: 한 상품의 최대 수량, selectItemCount: 총 개수를 세는 선택자, useCartStore: 장바구니 저장소 훅입니다.
export { MAX_QUANTITY, selectItemCount, useCartStore } from './model/store';
// useCartHydrated: 저장된 장바구니를 불러왔는지 알려 주는 훅입니다.
export { useCartHydrated } from './model/use-cart-hydration';
