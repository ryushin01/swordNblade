// 'use client': 수량을 고르고 장바구니에 담는 동작이 있어 클라이언트 컴포넌트입니다.
'use client';

// useId: 레이블과 셀렉트를 잇는 고유 id, useState: 고른 수량.
import { useId, useState } from 'react';
// 번역을 읽는 훅입니다.
import { useTranslations } from 'next-intl';
// 토스트 알림입니다.
import { toast } from 'sonner';

// 최대 수량과 장바구니 저장소입니다.
import { MAX_QUANTITY, useCartStore } from '@/entities/cart';
// 언어 경로를 붙여 주는 Link와 router입니다.
import { Link, useRouter } from '@/shared/i18n';
// 클래스 이름을 합치는 도우미입니다.
import { cn } from '@/shared/lib';
// 버튼과 셀렉트 공통 클래스입니다.
import { Button, selectClassName } from '@/shared/ui';

// 도검 타입입니다.
import type { Sword } from '@snb/domain';

/**
 * 수량을 골라 장바구니에 담는 영역입니다. 품절이면 안내만 보여 줍니다.
 */
export function AddToCart({ sword }: { sword: Sword }) {
  // 'AddToCart' 묶음의 번역입니다.
  const t = useTranslations('AddToCart');
  // 담기 함수만 저장소에서 꺼냅니다.
  const add = useCartStore((state) => state.add);
  // 토스트의 '장바구니 보기'를 눌렀을 때 이동하는 데 씁니다.
  const router = useRouter();
  // 고른 수량입니다. 처음은 1입니다.
  const [quantity, setQuantity] = useState(1);
  const selectId = useId();
  // 고를 수 있는 최대 수량은 재고와 주문 최대 수량 중 작은 쪽입니다.
  const max = Math.min(sword.stock, MAX_QUANTITY);

  // 품절이면 담기 대신 안내를 보여 줍니다. (훅은 모두 위에서 부른 뒤에 이른 반환을 합니다. 훅은 조건문보다 앞에 있어야 합니다.)
  if (sword.stock <= 0) {
    return <p className="text-ink-muted">{t('soldOut')}</p>;
  }

  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="grid gap-1.5">
        {/* 수량 레이블입니다. */}
        <label htmlFor={selectId} className="text-sm">
          {t('quantity')}
        </label>
        <select
          id={selectId}
          // 값과 변경 처리를 함께 주는 제어 컴포넌트입니다.
          value={quantity}
          onChange={(event) => setQuantity(Number(event.target.value))}
          className={cn(selectClassName, 'min-w-24')}
        >
          {/* 1부터 최대 수량까지 선택지를 만듭니다. */}
          {Array.from({ length: max }, (_, index) => index + 1).map((value) => (
            <option key={value} value={value}>
              {t('unit', { count: value })}
            </option>
          ))}
        </select>
      </div>
      <Button
        type="button"
        size="lg"
        className="h-11 flex-1 rounded-sm small-caps text-base"
        onClick={() => {
          // 장바구니에 담고,
          add(sword.id, quantity);
          // 토스트로 알립니다. 토스트 안의 버튼으로 바로 장바구니에 갈 수 있습니다.
          toast.success(t('added', { name: sword.name, count: quantity }), {
            action: { label: t('viewCart'), onClick: () => router.push('/cart') },
          });
        }}
      >
        {t('add')}
      </Button>
      {/* 토스트는 잠깐 떴다 사라지므로, 키보드 사용자를 위해 초점이 왔을 때만 보이는 장바구니 링크를 둡니다. */}
      <Link href="/cart" className="sr-only focus:not-sr-only focus:underline">
        {t('goToCart')}
      </Link>
    </div>
  );
}
