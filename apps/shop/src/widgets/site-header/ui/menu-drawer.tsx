// 'use client': 서랍을 열고 닫는 동작이 있어 클라이언트 컴포넌트입니다.
'use client';

// Suspense: 대기 화면 경계, useEffect: 그린 뒤 실행, useRef: DOM 요소를 가리키는 상자, useState: 상태.
import { Suspense, useEffect, useRef, useState } from 'react';
// 언어와 번역을 읽는 훅입니다.
import { useLocale, useTranslations } from 'next-intl';
// 닫기(X) 아이콘입니다.
import { X } from 'lucide-react';

// 분류 이름 함수와 분류 목록입니다.
import { categoryLabel, type Locale, SWORD_CATEGORIES } from '@snb/domain';

// 언어 링크입니다.
import { LocaleLinks, LocaleSwitch } from '@/features/switch-locale';
// 언어 경로를 붙여 주는 Link와, 지금 주소를 주는 훅입니다.
import { Link, usePathname } from '@/shared/i18n';

// 서랍 안 링크의 공통 클래스입니다(44px 높이).
const itemClassName = 'inline-flex min-h-11 items-center text-[0.8125rem] uppercase hover:opacity-70';

/**
 * 왼쪽에서 나오는 메뉴 서랍입니다.
 * 네이티브 <dialog>의 showModal()을 써서 초점을 서랍 안에 가두고 Escape로 닫으며(브라우저가 해 줌),
 * 닫히면 [메뉴] 버튼으로 초점을 돌려줍니다. 서랍 안 링크로 화면이 바뀌면 저절로 닫힙니다.
 * 직접 만든 <div> 모달은 초점 가두기·Escape·배경 비활성화를 모두 손으로 구현해야 하지만, <dialog>는 기본으로 해 줍니다.
 */
export function MenuDrawer() {
  // 번역 묶음을 여러 개 씁니다. 다른 화면에 이미 있는 문구를 다시 쓰기 위해서입니다.
  const t = useTranslations('Header');
  const home = useTranslations('Home');
  const compare = useTranslations('Compare');
  const footer = useTranslations('Footer');
  const forge = useTranslations('Forge');
  const tales = useTranslations('Tales');
  // 지금 화면의 언어입니다.
  const locale = useLocale() as Locale;
  // 지금 주소입니다. 바뀌면 서랍을 닫습니다.
  const pathname = usePathname();
  // <dialog> 요소를 가리킵니다. showModal()·close()를 부르려면 요소가 필요합니다.
  const dialog = useRef<HTMLDialogElement>(null);
  // [메뉴] 버튼을 가리킵니다. 닫힌 뒤 초점을 돌려줄 곳입니다.
  const trigger = useRef<HTMLButtonElement>(null);
  // 열림 상태입니다. aria-expanded로 화면 낭독기에 알리는 데 씁니다.
  const [open, setOpen] = useState(false);

  // 서랍을 닫습니다. 닫히면 아래 onClose가 불립니다.
  const close = () => dialog.current?.close();

  // 화면이 바뀌면(서랍 안 링크를 누르면) 닫습니다.
  useEffect(() => {
    dialog.current?.close();
  }, [pathname]);

  return (
    <>
      {/* [메뉴] 버튼입니다. */}
      <button
        // React 19에서는 ref를 일반 prop처럼 넘깁니다.
        ref={trigger}
        type="button"
        // aria-haspopup="dialog": 누르면 대화상자가 열린다고 알립니다.
        aria-haspopup="dialog"
        // aria-expanded: 지금 열려 있는지 알립니다.
        aria-expanded={open}
        onClick={() => {
          // showModal()은 "모달"로 엽니다. 뒤 화면은 조작할 수 없게 되고 초점이 서랍 안에 갇힙니다.
          dialog.current?.showModal();
          setOpen(true);
        }}
        className="inline-flex min-h-11 items-center pr-2 text-[0.8125rem] uppercase hover:opacity-70"
      >
        {/* 눈에 보이는 글자('메뉴')는 화면 낭독기에서 숨기고, */}
        <span aria-hidden="true">{t('menu')}</span>
        {/* 화면 낭독기에는 더 분명한 이름('메뉴 열기')을 읽어 줍니다. */}
        <span className="sr-only">{t('menuOpen')}</span>
      </button>
      {/* 서랍 본체입니다. */}
      <dialog
        ref={dialog}
        // 대화상자의 이름입니다.
        aria-label={t('menuNav')}
        // 닫힐 때(닫기 버튼·Escape·바깥 클릭 모두) 불립니다.
        onClose={() => {
          setOpen(false);
          // 초점을 [메뉴] 버튼으로 돌려줍니다. 돌려주지 않으면 키보드 사용자가 문서 처음부터 다시 가야 합니다.
          trigger.current?.focus();
        }}
        // closedby="any": 바깥(어두운 막)을 누르면 닫습니다(지원하는 브라우저에서만 동작하는 새 속성).
        closedby="any"
        // h-dvh는 주소창을 뺀 실제 보이는 높이입니다. backdrop:은 뒤에 깔리는 어두운 막의 모양입니다.
        className="menu-drawer fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-[min(26rem,100vw)] max-w-none bg-wall p-0 text-ink backdrop:bg-black/40"
      >
        <div className="grid min-h-full content-start gap-8 px-6 pt-4 pb-10 sm:px-9">
          {/* 서랍 머리: 제목과 닫기 버튼입니다. */}
          <div className="flex items-center justify-between">
            <span aria-hidden="true" className="text-[0.8125rem] uppercase">
              {t('menu')}
            </span>
            <button
              type="button"
              onClick={close}
              // 아이콘만 있는 버튼은 aria-label로 이름을 붙입니다.
              aria-label={t('menuClose')}
              className="-mr-3 inline-flex size-11 items-center justify-center hover:opacity-70"
            >
              <X aria-hidden="true" className="size-5" strokeWidth={1.3} />
            </button>
          </div>
          {/* 메뉴 링크들입니다. 묶음(section)마다 제목(h2)을 두고 aria-labelledby로 연결합니다. */}
          <nav aria-label={t('menuNav')} className="grid gap-8">
            {/* 첫째 묶음: 쇼핑(전체·분류별·할인·연표·이야기·비교·대장간). */}
            <section aria-labelledby="menu-shop" className="grid gap-1">
              <h2 id="menu-shop" className="text-[0.6875rem] text-ink-muted uppercase">
                {t('shopSection')}
              </h2>
              <ul>
                <li>
                  <Link href="/" className={itemClassName}>
                    {home('all')}
                  </Link>
                </li>
                {/* 분류 목록을 돌며 링크를 만듭니다. href에 객체를 주면 next-intl이 ?category=값을 붙여 줍니다. */}
                {SWORD_CATEGORIES.map((value) => (
                  <li key={value}>
                    <Link href={{ pathname: '/', query: { category: value } }} className={itemClassName}>
                      {categoryLabel(value, locale)}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link href={{ pathname: '/', query: { sale: '1' } }} className={itemClassName}>
                    {home('saleOnly')}
                  </Link>
                </li>
                <li>
                  <Link href="/timeline" className={itemClassName}>
                    {compare('timelineLink')}
                  </Link>
                </li>
                <li>
                  <Link href="/tales" className={itemClassName}>
                    {tales('navLink')}
                  </Link>
                </li>
                <li>
                  <Link href="/compare" className={itemClassName}>
                    {compare('navLink')}
                  </Link>
                </li>
                <li>
                  <Link href="/forge" className={itemClassName}>
                    {forge('navLink')}
                  </Link>
                </li>
              </ul>
            </section>
            {/* 둘째 묶음: 서비스(찜·장바구니·주문 조회·어드민). */}
            <section aria-labelledby="menu-service" className="grid gap-1">
              <h2 id="menu-service" className="text-[0.6875rem] text-ink-muted uppercase">
                {t('serviceSection')}
              </h2>
              <ul>
                <li>
                  <Link href="/wishlist" className={itemClassName}>
                    {t('wishlist')}
                  </Link>
                </li>
                <li>
                  <Link href="/cart" className={itemClassName}>
                    {t('cart')}
                  </Link>
                </li>
                <li>
                  <Link href="/orders/lookup" className={itemClassName}>
                    {footer('orderLookup')}
                  </Link>
                </li>
                <li>
                  {/* 어드민은 다른 앱(zone)이라 언어 경로 없이 일반 링크로 이동합니다. */}
                  <a href="/admin" hrefLang="ko" className={itemClassName}>
                    {footer('adminLink')}
                  </a>
                </li>
              </ul>
            </section>
          </nav>
          {/* 언어 링크입니다. 서버 HTML에는 fallback(같은 모양)이 그려집니다. */}
          <Suspense fallback={<LocaleLinks className="-ml-1.5" />}>
            <LocaleSwitch className="-ml-1.5" />
          </Suspense>
        </div>
      </dialog>
    </>
  );
}
