'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { X } from 'lucide-react';

import { categoryLabel, type Locale, SWORD_CATEGORIES } from '@snb/domain';

import { LocaleLinks, LocaleSwitch } from '@/features/switch-locale';
import { Link, usePathname } from '@/shared/i18n';

const itemClassName = 'inline-flex min-h-11 items-center text-[0.8125rem] uppercase hover:opacity-70';

/**
 * 왼쪽에서 나오는 메뉴 서랍. 네이티브 <dialog>의 showModal()을 써서 초점을 서랍 안에 가두고 Escape로 닫으며,
 * 닫히면 [메뉴] 버튼으로 초점을 돌려줍니다. 서랍 안 링크로 화면이 바뀌면 저절로 닫힙니다.
 */
export function MenuDrawer() {
  const t = useTranslations('Header');
  const home = useTranslations('Home');
  const compare = useTranslations('Compare');
  const footer = useTranslations('Footer');
  const locale = useLocale() as Locale;
  const pathname = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);

  const close = () => dialog.current?.close();

  // 화면이 바뀌면(서랍 안 링크를 누르면) 닫습니다.
  useEffect(() => {
    dialog.current?.close();
  }, [pathname]);

  return (
    <>
      <button
        ref={trigger}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          dialog.current?.showModal();
          setOpen(true);
        }}
        className="inline-flex min-h-11 items-center pr-2 text-[0.8125rem] uppercase hover:opacity-70"
      >
        <span aria-hidden="true">{t('menu')}</span>
        <span className="sr-only">{t('menuOpen')}</span>
      </button>
      <dialog
        ref={dialog}
        aria-label={t('menuNav')}
        onClose={() => {
          setOpen(false);
          trigger.current?.focus();
        }}
        // 바깥(어두운 막)을 누르면 닫습니다(브라우저가 지원하면).
        closedby="any"
        className="menu-drawer fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-[min(26rem,100vw)] max-w-none bg-wall p-0 text-ink backdrop:bg-black/40"
      >
        <div className="grid min-h-full content-start gap-8 px-6 pt-4 pb-10 sm:px-9">
          <div className="flex items-center justify-between">
            <span aria-hidden="true" className="text-[0.8125rem] uppercase">
              {t('menu')}
            </span>
            <button
              type="button"
              onClick={close}
              aria-label={t('menuClose')}
              className="-mr-3 inline-flex size-11 items-center justify-center hover:opacity-70"
            >
              <X aria-hidden="true" className="size-5" strokeWidth={1.3} />
            </button>
          </div>
          <nav aria-label={t('menuNav')} className="grid gap-8">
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
                  <Link href="/compare" className={itemClassName}>
                    {compare('navLink')}
                  </Link>
                </li>
              </ul>
            </section>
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
          <Suspense fallback={<LocaleLinks className="-ml-1.5" />}>
            <LocaleSwitch className="-ml-1.5" />
          </Suspense>
        </div>
      </dialog>
    </>
  );
}
