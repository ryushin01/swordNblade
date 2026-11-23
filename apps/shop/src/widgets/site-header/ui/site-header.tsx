import { Suspense } from 'react';
import { useTranslations } from 'next-intl';
import { Search } from 'lucide-react';

import { LocaleLinks, LocaleSwitch } from '@/features/switch-locale';
import { Link } from '@/shared/i18n';
import { Wordmark } from '@/shared/ui';

import { AccountLink } from './account-link';
import { CartLink } from './cart-link';
import { iconLinkClassName } from './count-badge';
import { HeaderAutoHide } from './header-auto-hide';
import { MenuDrawer } from './menu-drawer';
import { WishlistLink } from './wishlist-link';
import { WishlistSync } from './wishlist-sync';

/**
 * 가운데 글자 로고를 둔 세 칸 머리글: 왼쪽 [메뉴]·찾기, 가운데 로고, 오른쪽 언어·찜·계정·장바구니.
 * 화면 위에 붙어 있다가 아래로 스크롤하면 숨고, 첫 화면의 어두운 무대 위에서는 투명한 바탕에 흰 글자로 보입니다
 * (globals.css의 .site-header).
 */
export function SiteHeader() {
  const t = useTranslations('Header');
  return (
    <header id="site-header" className="site-header sticky top-0 z-30 bg-wall text-ink print:hidden">
      <div className="mx-auto grid h-16 max-w-[90rem] grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 sm:h-[5.375rem] sm:px-9">
        <div className="flex items-center gap-1">
          <MenuDrawer />
          <Link href={{ pathname: '/', hash: 'search' }} className={`${iconLinkClassName} max-sm:hidden`}>
            <Search aria-hidden="true" className="size-4" strokeWidth={1.4} />
            <span className="sr-only">{t('search')}</span>
          </Link>
        </div>
        <Link href="/" className="inline-flex min-h-11 items-center">
          <Wordmark />
        </Link>
        <div className="flex items-center justify-end">
          {/* 서버 HTML에도 같은 모양의 링크를 그려 두어, hydrate 뒤에 머리글 폭이 바뀌지 않게 합니다. */}
          <Suspense fallback={<LocaleLinks className="mr-2 hidden lg:block" />}>
            <LocaleSwitch className="mr-2 hidden lg:block" />
          </Suspense>
          <WishlistLink />
          <WishlistSync />
          <AccountLink />
          <CartLink />
        </div>
      </div>
      <HeaderAutoHide targetId="site-header" />
    </header>
  );
}
