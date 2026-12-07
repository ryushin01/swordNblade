// 대기 화면 경계입니다.
import { Suspense } from 'react';
// 번역을 읽는 훅입니다. 이 파일은 서버 컴포넌트이고, 동작이 필요한 조각만 클라이언트 컴포넌트로 나눠 불러옵니다.
import { useTranslations } from 'next-intl';
// 돋보기 아이콘입니다.
import { Search } from 'lucide-react';

// 언어 링크입니다.
import { LocaleLinks, LocaleSwitch } from '@/features/switch-locale';
// 언어 경로를 붙여 주는 Link입니다.
import { Link } from '@/shared/i18n';
// 글자 로고입니다.
import { Wordmark } from '@/shared/ui';

// 머리글을 이루는 작은 조각들입니다. 같은 슬라이스 안이라 상대 경로로 가져옵니다.
import { AccountLink } from './account-link';
import { CartLink } from './cart-link';
import { iconLinkClassName } from './count-badge';
import { HeaderAutoHide } from './header-auto-hide';
import { MenuDrawer } from './menu-drawer';
import { WishlistLink } from './wishlist-link';
import { WishlistSync } from './wishlist-sync';

/**
 * 가운데 글자 로고를 둔 세 칸 머리글입니다: 왼쪽 [메뉴]·찾기, 가운데 로고, 오른쪽 언어·찜·계정·장바구니.
 * 화면 위에 붙어 있다가 아래로 스크롤하면 숨고, 첫 화면의 어두운 무대 위에서는 투명한 바탕에 흰 글자로 보입니다
 * (globals.css의 .site-header).
 */
export function SiteHeader() {
  // 'Header' 묶음의 번역을 읽습니다.
  const t = useTranslations('Header');
  return (
    // sticky top-0: 스크롤해도 화면 위에 붙어 있습니다. z-30: 본문보다 위에 그립니다.
    <header id="site-header" className="site-header sticky top-0 z-30 bg-wall text-ink print:hidden">
      {/* grid-cols-[1fr_auto_1fr]: 왼쪽·오른쪽이 같은 폭을 나눠 가져 가운데 로고가 정확히 중앙에 옵니다. */}
      <div className="mx-auto grid h-16 max-w-[90rem] grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 sm:h-[5.375rem] sm:px-9">
        {/* 왼쪽: 메뉴 서랍과 찾기 링크입니다. */}
        <div className="flex items-center gap-1">
          <MenuDrawer />
          {/* 첫 화면의 검색 칸(#search)으로 갑니다. 좁은 화면에서는 숨깁니다(max-sm:hidden). */}
          <Link href={{ pathname: '/', hash: 'search' }} className={`${iconLinkClassName} max-sm:hidden`}>
            <Search aria-hidden="true" className="size-4" strokeWidth={1.4} />
            <span className="sr-only">{t('search')}</span>
          </Link>
        </div>
        {/* 가운데: 로고는 첫 화면으로 가는 링크입니다. */}
        <Link href="/" className="inline-flex min-h-11 items-center">
          <Wordmark />
        </Link>
        {/* 오른쪽: 언어·찜·계정·장바구니입니다. */}
        <div className="flex items-center justify-end">
          {/* 서버 HTML에도 같은 모양의 링크를 그려 두어, hydrate 뒤에 머리글 폭이 바뀌지 않게 합니다. */}
          <Suspense fallback={<LocaleLinks className="mr-2 hidden lg:block" />}>
            <LocaleSwitch className="mr-2 hidden lg:block" />
          </Suspense>
          <WishlistLink />
          {/* 화면에 보이지 않고, 로그인하면 찜을 계정과 맞추는 일만 합니다. */}
          <WishlistSync />
          <AccountLink />
          <CartLink />
        </div>
      </div>
      {/* 화면에 보이지 않고, 스크롤에 따라 머리글을 숨기는 일만 합니다. */}
      <HeaderAutoHide targetId="site-header" />
    </header>
  );
}
