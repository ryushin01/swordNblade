// 'use client': 수량을 바꾸고 줄을 지우는 동작이 있어 클라이언트 컴포넌트입니다.
'use client';

// 레이블과 셀렉트를 잇는 고유 id를 만듭니다.
import { useId } from 'react';
// 번역을 읽는 훅입니다.
import { useTranslations } from 'next-intl';

// 최대 수량과 장바구니 저장소입니다.
import { MAX_QUANTITY, useCartStore } from '@/entities/cart';
// 지우기 버튼에 붙이는 표시(data 속성)의 이름입니다.
import { REMOVE_CONTROL_ATTRIBUTE } from '@/shared/lib/use-removal-focus';
// 셀렉트 공통 클래스입니다.
import { selectClassName } from '@/shared/ui';

/**
 * 수량 셀렉트입니다. 장바구니 표의 한 칸에 들어갑니다.
 */
export function QuantitySelect({
  swordId,
  name,
  quantity,
  stock,
}: {
  // 어느 도검의 수량인지입니다.
  swordId: string;
  // 화면 낭독기용 레이블에 넣을 도검 이름입니다.
  name: string;
  // 지금 수량입니다.
  quantity: number;
  // 남은 재고입니다. 고를 수 있는 최대 수량을 정합니다.
  stock: number;
}) {
  // 'Cart' 묶음의 번역입니다.
  const t = useTranslations('Cart');
  const id = useId();
  // 수량을 바꾸는 함수만 저장소에서 꺼냅니다.
  const setQuantity = useCartStore((state) => state.setQuantity);
  // 고를 수 있는 최대 수량: 재고와 주문 최대 수량 중 작은 쪽이며, 최소 1입니다.
  const max = Math.max(1, Math.min(stock, MAX_QUANTITY));
  return (
    <>
      {/* 표의 칸이 좁아 레이블은 숨기되(sr-only), 화면 낭독기는 '쌍수도 수량'처럼 읽습니다. */}
      <label htmlFor={id} className="sr-only">
        {t('quantityOf', { name })}
      </label>
      <select
        id={id}
        // 값과 변경 처리를 함께 주는 제어 컴포넌트입니다.
        value={quantity}
        // 셀렉트의 값은 문자열이라 숫자로 바꿔 저장합니다.
        onChange={(event) => setQuantity(swordId, Number(event.target.value))}
        className={selectClassName}
      >
        {/* 1부터 최대 수량까지 선택지를 만듭니다. 이미 담은 수량이 재고보다 많아도 그 값이 보이도록 둘 중 큰 쪽까지 만듭니다. */}
        {/* Array.from({ length: n }, (_, i) => i + 1)은 [1, 2, …, n]을 만드는 관용 표현입니다. */}
        {Array.from({ length: Math.max(max, quantity) }, (_, index) => index + 1).map((value) => (
          <option key={value} value={value}>
            {value}
          </option>
        ))}
      </select>
    </>
  );
}

/**
 * 줄 지우기 버튼입니다.
 */
export function RemoveLineButton({
  swordId,
  name,
  onBeforeRemove,
}: {
  swordId: string;
  name: string;
  // 지우기 전에 초점을 옮길 곳을 정합니다(목록의 다음 줄 버튼 등).
  onBeforeRemove?: (button: HTMLButtonElement) => void;
}) {
  // 'Cart' 묶음의 번역입니다.
  const t = useTranslations('Cart');
  // 줄을 지우는 함수만 저장소에서 꺼냅니다.
  const remove = useCartStore((state) => state.remove);
  return (
    <button
      type="button"
      // 상수에 담긴 이름으로 data 속성을 붙입니다(계산된 키를 가진 객체를 펼침).
      {...{ [REMOVE_CONTROL_ATTRIBUTE]: '' }}
      onClick={(event) => {
        // 먼저 초점을 옮기고(버튼이 사라지기 전에),
        onBeforeRemove?.(event.currentTarget);
        // 그다음 줄을 지웁니다.
        remove(swordId);
      }}
      className="min-h-11 px-2 text-sm text-ink-muted underline underline-offset-4 hover:text-ink"
    >
      {/* 눈에 보이는 글자는 '빼기'이고, */}
      <span>{t('remove')}</span>
      {/* 화면 낭독기에는 어느 도검인지까지 읽어 줍니다. */}
      <span className="sr-only">{t('removeOf', { name })}</span>
    </button>
  );
}
