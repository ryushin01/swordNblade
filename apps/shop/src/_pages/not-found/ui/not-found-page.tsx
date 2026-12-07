// 부르면 404 처리로 넘어가는 Next.js 함수입니다.
import { notFound } from 'next/navigation';
// 번역을 읽는 훅(컴포넌트용)과 함수(서버 async용)입니다.
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';

// 언어 경로를 붙여 주는 Link와 지원 언어 목록입니다.
import { Link, routing } from '@/shared/i18n';

// 메타데이터 타입입니다.
import type { Metadata } from 'next';

/**
 * 404 화면의 제목을 만듭니다. 첫 화면 제목과 같으면 어느 화면인지 구분되지 않습니다(KWCAG 6.4.2 제목 제공).
 * 없는 주소를 받는 catch-all 페이지([...rest])에 답니다. 언어별 레이아웃 아래의 not-found.tsx에 단 메타데이터는 쓰이지 않습니다.
 */
export async function generateNotFoundMetadata(): Promise<Metadata> {
  const t = await getTranslations('NotFound');
  return { title: t('title') };
}

/**
 * 404 화면입니다. 머리글·바닥글은 레이아웃이 그대로 그려 줍니다.
 */
export function NotFoundPage() {
  // 번역 묶음 두 개를 읽습니다.
  const t = useTranslations('NotFound');
  const common = useTranslations('Common');
  return (
    <div className="grid justify-items-center gap-4 px-4 py-32 text-center">
      {/* 작은 머리말 '404'입니다. */}
      <p className="small-caps text-sm text-accent">404</p>
      {/* 화면의 제목(h1)입니다. */}
      <h1 className="text-carved text-3xl">{t('title')}</h1>
      {/* 첫 화면(검의 회랑)으로 돌아가는 링크입니다. */}
      <Link href="/" className="underline underline-offset-4">
        {common('backToWall')}
      </Link>
    </div>
  );
}

/**
 * 없는 주소를 받는 화면입니다. 그리지 않고 곧바로 404 화면으로 넘깁니다(언어별 레이아웃 안의 not-found가 그려짐).
 * 반환 타입 never는 "정상적으로 끝나지 않는 함수"라는 뜻입니다. notFound()가 예외를 던지기 때문입니다.
 */
export function CatchAllPage(): never {
  notFound();
}

/**
 * 정적 내보내기(STATIC_EXPORT=1)는 동적 경로마다 만들 주소 목록이 있어야 해서 자리표시('_') 하나만 만듭니다.
 * 없는 주소는 호스팅이 404.html로 답하며, Next 서버로 빌드하면 쓰이지 않습니다.
 */
export function generateCatchAllStaticParams() {
  return routing.locales.map((locale) => ({ locale, rest: ['_'] }));
}
