// 'use client': TanStack Query 훅은 브라우저에서 동작합니다.
'use client';

// useQuery: 서버 데이터를 "읽는" 훅, useMutation: 서버 데이터를 "바꾸는" 훅, useQueryClient: 캐시를 직접 다루는 도구입니다.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

// API 클라이언트와 실패 응답 오류 클래스입니다.
import { api, ApiRequestError } from '@/shared/api';

// 주문 키를 이 기기에 저장하고 꺼내는 함수들입니다.
import { orderKeyFor, rememberOrderKey } from '../model/order-keys';

// 주문 요청 본문의 타입입니다. `import type`이라 @snb/mocks 코드가 번들에 들어오지 않습니다.
import type { CreateOrderBody } from '@snb/mocks';

/**
 * 주문 확인을 읽습니다.
 * 이 기기에서 주문했거나 비회원 주문 조회로 찾은 주문은 주문 키를 함께 보냅니다(회원은 로그인 토큰으로 엽니다).
 */
export function useOrder(id: string) {
  return useQuery({
    // queryKey는 캐시의 이름표입니다. 같은 키면 같은 데이터로 보고 다시 받지 않습니다.
    queryKey: ['orders', id],
    // queryFn은 실제로 데이터를 받아 오는 함수입니다.
    queryFn: () => {
      // 이 기기에 남겨 둔 주문 키를 찾습니다.
      const key = orderKeyFor(id);
      return api.getOrder({
        // 주문번호를 주소에 넣을 수 있게 부호화합니다.
        params: { id: encodeURIComponent(id) },
        // 키가 있을 때만 헤더를 붙입니다. `...(조건 ? {…} : {})`는 "조건부로 속성 넣기" 문법입니다.
        ...(key ? { headers: { 'X-Order-Key': key } } : {}),
      });
    },
  });
}

/**
 * 비회원 주문 조회: 주문번호와 주문할 때 쓴 이메일이 맞으면 주문 키를 받아 이 기기에 남깁니다.
 */
export function useLookupOrder() {
  return useMutation({
    // mutationFn은 `mutate(값)`을 부르면 실행되는 함수입니다.
    mutationFn: (body: { id: string; email: string }) => api.lookupOrder(body),
    // 성공하면 받은 키를 저장해, 이어서 주문 확인 화면을 열 수 있게 합니다.
    onSuccess: ({ id, accessKey }) => rememberOrderKey(id, accessKey),
  });
}

/**
 * 주문을 만듭니다. 성공·실패에 따라 관련 캐시를 정리합니다.
 */
export function useCreateOrder() {
  // 캐시를 직접 고치거나 "낡았다"고 표시할 때 씁니다.
  const queryClient = useQueryClient();
  return useMutation({
    // 주문 본문을 Mock API에 보냅니다.
    mutationFn: (body: CreateOrderBody) => api.createOrder(body),
    onSuccess: (order) => {
      // 주문 확인을 이 기기에서 다시 열 수 있게 주문 키를 남깁니다.
      if (order.accessKey) rememberOrderKey(order.id, order.accessKey);
      // 방금 받은 주문을 캐시에 넣어 둡니다. 주문 완료 화면이 다시 요청하지 않고 바로 그립니다.
      queryClient.setQueryData(['orders', order.id], order);
      // 재고가 바뀌었으므로 상품 목록을 새로 받습니다. invalidateQueries는 "이 키의 데이터는 낡았으니 다시 받아라"는 뜻입니다.
      // void는 "이 Promise의 결과를 기다리지 않는다"는 표시입니다.
      void queryClient.invalidateQueries({ queryKey: ['swords'] });
    },
    onError: (error) => {
      // Mock API가 이유(code)를 붙여 거절한 경우만 처리합니다. 네트워크 오류 등은 화면이 일반 오류로 알립니다.
      if (!(error instanceof ApiRequestError)) return;
      // 주문하는 사이 금액이 바뀌었는지입니다.
      const priceChanged = error.code === 'price-changed';
      // 금액이 바뀌었거나 재고가 줄었으면 상품을 새로 받습니다. 장바구니가 바뀐 가격·품절·재고 부족을 알리게 됩니다.
      if (priceChanged || error.code === 'out-of-stock') void queryClient.invalidateQueries({ queryKey: ['swords'] });
      // 금액이 바뀐 경우에는 관세율도 새로 받아 주문서에 바뀐 금액을 보여 줍니다.
      if (priceChanged) void queryClient.invalidateQueries({ queryKey: ['customs-config'] });
    },
  });
}

// 화면(주문서)이 본문 타입을 여기서 가져갈 수 있게 다시 내보냅니다.
export type { CreateOrderBody };
