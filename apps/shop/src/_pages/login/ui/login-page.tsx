// 대기 화면 경계입니다.
import { Suspense } from 'react';
// 서버 컴포넌트에서 번역을 읽고 이번 렌더의 언어를 정합니다.
import { getTranslations, setRequestLocale } from 'next-intl/server';

// 정적 내보내기로 빌드 중인지입니다.
import { STATIC_EXPORT } from '@/shared/config';
// 언어 타입, 언어별 주소 메타데이터 함수, Link입니다.
import { type AppLocale, languageAlternates, Link } from '@/shared/i18n';
// 주소 값 정리 함수와 돌아갈 주소 검사 함수입니다.
import { firstParam, safeNextPath } from '@/shared/lib';

// 로그인 폼과, 정적 배포에서 주소를 브라우저에서 읽는 컴포넌트입니다.
import { LoginForm } from './login-form';
import { LoginFormFromUrl } from './login-form-from-url';

// 메타데이터 타입입니다.
import type { Metadata } from 'next';

// 주소의 [locale] 값과 검색 조건(?next=)의 타입입니다.
type Params = Promise<{ locale: string }>;
type SearchParams = Promise<{ next?: string | string[] }>;

/**
 * 이 화면의 <title>을 만듭니다. 검색 결과에는 나오지 않게 합니다.
 */
export async function generateLoginMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Meta' });
  return { title: t('login'), alternates: languageAlternates('/login', locale as AppLocale), robots: { index: false } };
}

/**
 * 로그인 화면의 서버 쪽입니다.
 */
export async function LoginPage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  // 주소의 언어를 꺼내 이번 렌더의 언어로 정합니다.
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('Auth');
  // 정적 내보내기에서는 서버가 검색 조건을 읽을 수 없어 브라우저에서 읽습니다.
  const form = STATIC_EXPORT ? (
    // 서버 HTML에는 기본 주소(/account)로 가는 폼을 그려 두고, 브라우저에서 실제 next 값으로 바뀝니다.
    <Suspense fallback={<LoginForm next={safeNextPath(undefined)} />}>
      <LoginFormFromUrl />
    </Suspense>
  ) : (
    // 서버 모드: 서버가 next 값을 읽고 검사해 넘깁니다.
    <LoginForm next={safeNextPath(firstParam((await searchParams).next))} />
  );
  return (
    <div className="mx-auto grid w-full max-w-md gap-6 px-4 py-12">
      {/* 화면의 제목과 안내 글입니다. */}
      <h1 className="text-carved text-center text-3xl">{t('loginTitle')}</h1>
      <p className="text-center text-ink-muted">{t('loginIntro')}</p>
      {form}
      {/* 비회원은 주문 조회로 갈 수 있다는 안내입니다. {' '}는 글자와 링크 사이의 공백입니다. */}
      <p className="text-center text-sm text-ink-muted">
        {t('orderLookupHint')}{' '}
        <Link href="/orders/lookup" className="inline-flex min-h-6 items-center text-ink underline underline-offset-4">
          {t('orderLookup')}
        </Link>
      </p>
    </div>
  );
}
