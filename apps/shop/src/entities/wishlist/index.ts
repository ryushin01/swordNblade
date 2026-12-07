// entities/wishlist(찜 목록)의 공개 API입니다.
//
// toValidIds: 저장값에서 문자열 id만 남기는 검사 함수, useWishlistStore: 찜 저장소 훅입니다.
export { toValidIds, useWishlistStore } from './model/store';
// useWishlistHydrated: 저장된 찜 목록을 불러왔는지 알려 주는 훅입니다.
export { useWishlistHydrated } from './model/use-wishlist-hydration';
