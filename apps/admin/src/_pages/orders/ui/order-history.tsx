// 날짜를 원하는 모양의 글자로 바꾸는 라이브러리입니다.
import dayjs from 'dayjs';

// 주문 타입, 상태를 바꾼 주체의 타입, 상태의 한국어 이름입니다.
import { type Order, ORDER_STATUS_LABEL, type OrderActor } from '@snb/domain';

/**
 * 상태를 바꾼 주체의 한국어 이름입니다. 어드민 화면에서만 쓰는 문구라 공용 도메인 패키지가 아니라 여기에 둡니다
 * (도메인 패키지의 문구는 쇼핑몰의 한글 글꼴 검사 범위에 들어갑니다).
 */
const ORDER_ACTOR_LABEL: Record<OrderActor, string> = {
  customer: '고객',
  admin: '어드민',
  system: '시스템',
};

/**
 * 주문의 상태 변경 이력입니다. 누가(고객·어드민) 언제 어떤 상태로 바꿨는지 오래된 것부터 차례로 적습니다.
 * 이력을 남기기 전(1.19.0 전)에 만든 주문은 기록이 없으므로 그 사실을 알립니다.
 */
export function OrderHistory({ order }: { order: Order }) {
  // 이력이 없거나 비어 있으면 안내만 보여 줍니다.
  if (!order.history?.length) {
    return <span>이력을 남기기 전에 만든 주문입니다. 다음 상태 변경부터 기록됩니다.</span>;
  }
  return (
    // 순서가 뜻을 가지므로 번호 목록(ol)으로 그립니다. 화면 낭독기가 "목록, 항목 n개"로 읽습니다.
    <ol style={{ margin: 0, paddingInlineStart: '1.25em' }}>
      {order.history.map((change, index) => (
        // 같은 시각에 두 번 바뀔 수 있어 시각과 순번을 함께 key로 씁니다.
        <li key={`${change.at}-${index}`}>
          {/* <time>의 dateTime에는 기계가 읽는 원래 값을, 화면에는 읽기 쉬운 모양을 둡니다. */}
          <time dateTime={change.at}>{dayjs(change.at).format('YYYY-MM-DD HH:mm')}</time> ·{' '}
          {ORDER_STATUS_LABEL[change.status]} · {ORDER_ACTOR_LABEL[change.by]}
        </li>
      ))}
    </ol>
  );
}
