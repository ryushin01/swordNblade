// 'use client': 브라우저에 저장된 찜 개수를 보여 주므로 클라이언트 컴포넌트입니다.
'use client';

// 번역을 읽는 훅입니다.
import { useTranslations } from 'next-intl';
// 하트 아이콘입니다.
import { Heart } from 'lucide-react';

// 찜 저장소와 불러오기 훅입니다.
import { useWishlistHydrated, useWishlistStore } from '@/entities/wishlist';
// 언어 경로를 붙여 주는 Link입니다.
import { Link } from '@/shared/i18n';
// 클래스 이름을 합치는 도우미입니다.
import { cn } from '@/shared/lib';

// 개수 배지와 아이콘 링크의 공통 모양입니다.
import { CountBadge, iconLinkClassName } from './count-badge';

/**
 * 찜 목록 링크입니다. 아이콘과 개수 배지만 보이고 이름과 개수는 화면 낭독기에 읽힙니다.
 */
export function WishlistLink({ className }: { className?: string }) {
  // 'Header' 묶음의 번역을 읽습니다.
  const t = useTranslations('Header');
  // 저장된 찜 목록을 불러왔는지입니다.
  const hydrated = useWishlistHydrated();
  // 찜한 개수만 구독합니다. 목록 내용이 바뀌어도 개수가 같으면 다시 그리지 않습니다.
  const count = useWishlistStore((state) => state.ids.length);
  // 불러오기 전에는 서버 HTML과 같게 0으로 보여 줍니다.
  const shown = hydrated ? count : 0;
  return (
    <Link href="/wishlist" className={cn(iconLinkClassName, className)}>
      {/* 아이콘은 장식입니다. */}
      <Heart aria-hidden="true" className="size-[1.125rem]" strokeWidth={1.3} />
      {/* 링크 이름('찜 목록')입니다. */}
      <span className="sr-only">{t('wishlist')}</span>
      {/* 눈에 보이는 숫자 배지입니다. */}
      <CountBadge count={shown} />
      {/* 화면 낭독기가 읽는 개수 글자입니다. */}
      <span className="sr-only">{t('wishlistCount', { count: shown })}</span>
    </Link>
  );
}
