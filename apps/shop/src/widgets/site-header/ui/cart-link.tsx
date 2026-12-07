// 'use client': 브라우저에 저장된 장바구니 개수를 보여 주므로 클라이언트 컴포넌트입니다.
'use client';

// 번역을 읽는 훅입니다.
import { useTranslations } from 'next-intl';
// 쇼핑백 모양 아이콘입니다.
import { ShoppingBag } from 'lucide-react';

// 개수 선택자, 불러오기 훅, 장바구니 저장소입니다.
import { selectItemCount, useCartHydrated, useCartStore } from '@/entities/cart';
// 언어 경로를 붙여 주는 Link입니다.
import { Link } from '@/shared/i18n';

// 개수 배지와 아이콘 링크의 공통 모양입니다.
import { CountBadge, iconLinkClassName } from './count-badge';

/**
 * 장바구니 링크입니다. 아이콘과 개수 배지만 보이고 이름과 개수는 화면 낭독기에 읽힙니다.
 */
export function CartLink() {
  // 'Header' 묶음의 번역을 읽습니다.
  const t = useTranslations('Header');
  // 저장된 장바구니를 불러왔는지입니다.
  const hydrated = useCartHydrated();
  // 담긴 총 개수입니다. 선택자를 쓰면 개수가 바뀔 때만 다시 그립니다.
  const count = useCartStore(selectItemCount);
  // 불러오기 전에는 서버 HTML과 같게 0으로 보여 줍니다(hydrate 어긋남 방지).
  const shown = hydrated ? count : 0;
  return (
    <Link href="/cart" className={iconLinkClassName}>
      {/* 아이콘은 장식입니다. */}
      <ShoppingBag aria-hidden="true" className="size-[1.125rem]" strokeWidth={1.3} />
      {/* 링크 이름('장바구니')입니다. */}
      <span className="sr-only">{t('cart')}</span>
      {/* aria-live="polite": 개수가 바뀌면 화면 낭독기가 하던 말을 마친 뒤 알려 줍니다. */}
      <span aria-live="polite">
        {/* 눈에 보이는 숫자 배지입니다(화면 낭독기에는 숨김). */}
        <CountBadge count={shown} />
        {/* 화면 낭독기가 읽는 '3개' 같은 글자입니다. */}
        <span className="sr-only">{t('cartCount', { count: shown })}</span>
      </span>
    </Link>
  );
}
