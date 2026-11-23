'use client';

import { useTranslations } from 'next-intl';
import { Heart } from 'lucide-react';

import { useWishlistHydrated, useWishlistStore } from '@/entities/wishlist';
import { Link } from '@/shared/i18n';
import { cn } from '@/shared/lib';

import { CountBadge, iconLinkClassName } from './count-badge';

/** 찜 목록 링크. 아이콘과 개수 배지만 보이고 이름과 개수는 화면낭독기에 읽힙니다. */
export function WishlistLink({ className }: { className?: string }) {
  const t = useTranslations('Header');
  const hydrated = useWishlistHydrated();
  const count = useWishlistStore((state) => state.ids.length);
  const shown = hydrated ? count : 0;
  return (
    <Link href="/wishlist" className={cn(iconLinkClassName, className)}>
      <Heart aria-hidden="true" className="size-[1.125rem]" strokeWidth={1.3} />
      <span className="sr-only">{t('wishlist')}</span>
      <CountBadge count={shown} />
      <span className="sr-only">{t('wishlistCount', { count: shown })}</span>
    </Link>
  );
}
