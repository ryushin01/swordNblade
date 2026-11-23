'use client';

import { useTranslations } from 'next-intl';
import { ShoppingBag } from 'lucide-react';

import { selectItemCount, useCartHydrated, useCartStore } from '@/entities/cart';
import { Link } from '@/shared/i18n';

import { CountBadge, iconLinkClassName } from './count-badge';

/** 장바구니 링크. 아이콘과 개수 배지만 보이고 이름과 개수는 화면낭독기에 읽힙니다. */
export function CartLink() {
  const t = useTranslations('Header');
  const hydrated = useCartHydrated();
  const count = useCartStore(selectItemCount);
  const shown = hydrated ? count : 0;
  return (
    <Link href="/cart" className={iconLinkClassName}>
      <ShoppingBag aria-hidden="true" className="size-[1.125rem]" strokeWidth={1.3} />
      <span className="sr-only">{t('cart')}</span>
      <span aria-live="polite">
        <CountBadge count={shown} />
        <span className="sr-only">{t('cartCount', { count: shown })}</span>
      </span>
    </Link>
  );
}
