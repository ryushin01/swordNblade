import { Suspense } from 'react';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import { STATIC_EXPORT } from '@/shared/config';
import { type AppLocale, languageAlternates, Link } from '@/shared/i18n';
import { firstParam, safeNextPath } from '@/shared/lib';

import { LoginForm } from './login-form';
import { LoginFormFromUrl } from './login-form-from-url';

import type { Metadata } from 'next';

type Params = Promise<{ locale: string }>;
type SearchParams = Promise<{ next?: string | string[] }>;

export async function generateLoginMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Meta' });
  return { title: t('login'), alternates: languageAlternates('/login', locale as AppLocale), robots: { index: false } };
}

export async function LoginPage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('Auth');
  // 정적 내보내기에서는 서버가 검색 조건을 읽을 수 없어 브라우저에서 읽습니다.
  const form = STATIC_EXPORT ? (
    <Suspense fallback={<LoginForm next={safeNextPath(undefined)} />}>
      <LoginFormFromUrl />
    </Suspense>
  ) : (
    <LoginForm next={safeNextPath(firstParam((await searchParams).next))} />
  );
  return (
    <div className="mx-auto grid w-full max-w-md gap-6 px-4 py-12">
      <h1 className="text-carved text-center text-3xl">{t('loginTitle')}</h1>
      <p className="text-center text-ink-muted">{t('loginIntro')}</p>
      {form}
      <p className="text-center text-sm text-ink-muted">
        {t('orderLookupHint')}{' '}
        <Link href="/orders/lookup" className="inline-flex min-h-6 items-center text-ink underline underline-offset-4">
          {t('orderLookup')}
        </Link>
      </p>
    </div>
  );
}
