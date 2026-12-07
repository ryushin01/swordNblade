// 서버 컴포넌트에서 번역을 읽고(getTranslations), 이번 렌더의 언어를 정합니다(setRequestLocale).
import { getTranslations, setRequestLocale } from 'next-intl/server';

// 언어 타입과 언어별 주소 메타데이터 함수입니다.
import { type AppLocale, languageAlternates } from '@/shared/i18n';

// 실제 내용을 그리는 클라이언트 컴포넌트입니다.
import { AccountView } from './account-view';

// 메타데이터 타입입니다.
import type { Metadata } from 'next';

// 주소의 [locale] 값입니다. Next.js 15부터 Promise로 옵니다.
type Params = Promise<{ locale: string }>;

/**
 * 이 화면의 <title>과 검색 엔진 안내를 만듭니다.
 */
export async function generateAccountMetadata({ params }: { params: Params }): Promise<Metadata> {
  // 주소의 언어를 꺼냅니다.
  const { locale } = await params;
  // 'Meta' 묶음의 번역을 읽습니다.
  const t = await getTranslations({ locale, namespace: 'Meta' });
  return {
    // 화면 제목입니다. 루트 레이아웃의 template에 따라 '내 계정 · 사이트 이름'이 됩니다.
    title: t('account'),
    // 한국어·영어 주소 쌍을 알립니다.
    alternates: languageAlternates('/account', locale as AppLocale),
    // 개인 화면이라 검색 결과에 나오지 않게 합니다(noindex).
    robots: { index: false },
  };
}

/**
 * 내 계정 화면의 서버 쪽 껍데기입니다. 제목은 서버에서 그리고, 로그인 여부에 따라 달라지는 내용은 AccountView(클라이언트)가 그립니다.
 * 이렇게 나누면 제목은 JS 없이도 바로 보이고, 브라우저로 보내는 JS도 줄어듭니다.
 */
export async function AccountPage({ params }: { params: Params }) {
  // 주소의 언어를 꺼내 이번 렌더의 언어로 정합니다(정적으로 그리기 위해 필요).
  const { locale } = await params;
  setRequestLocale(locale);
  // 'Account' 묶음의 번역을 읽습니다.
  const t = await getTranslations('Account');
  return (
    <div className="mx-auto grid w-full max-w-2xl gap-8 px-4 py-12">
      {/* 화면의 제목(h1)입니다. */}
      <h1 className="text-carved text-center text-3xl">{t('title')}</h1>
      <AccountView />
    </div>
  );
}
