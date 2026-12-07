// 'use client': 주소의 검색 조건(useSearchParams)을 읽으므로 클라이언트 컴포넌트입니다.
'use client';

// 주소의 ?뒤 값(검색 조건)을 읽는 훅입니다.
import { useSearchParams } from 'next/navigation';
// 언어와 번역을 읽는 훅입니다.
import { useLocale, useTranslations } from 'next-intl';

// 언어별 주소를 만드는 함수, 지원 언어 목록, 언어 경로를 뺀 지금 주소를 주는 훅입니다.
import { getPathname, routing, usePathname } from '@/shared/i18n';
// 클래스 이름을 합치는 도우미입니다.
import { cn } from '@/shared/lib';

/**
 * 지금 보고 있는 주소와 검색 조건을 그대로 두고 언어만 바꾸는 링크입니다.
 * 언어를 바꾸면 루트 레이아웃([locale])이 통째로 바뀌므로 클라이언트 이동 대신 문서를 새로 받습니다(<a>).
 * 클라이언트 이동이면 루트 레이아웃(html의 lang, 번역 제공자)까지 다시 만들어져 화면 전체가 새로 그려집니다.
 * <a>는 미리 불러오기를 하지 않으므로, 언어별 주소를 미리 불러올 때 /ko/... 리디렉션으로 페이지가 다시 열려 Mock API 시작이 끊기는 문제도 생기지 않습니다.
 * 링크 글자는 그 언어로 쓰고 lang·hrefLang을 붙여 화면 낭독기가 그 언어로 읽게 합니다.
 */
export function LocaleSwitch({ className }: { className?: string }) {
  // 지금 주소의 검색 조건입니다. 이 훅을 쓰는 컴포넌트는 <Suspense>로 감싸야 정적으로 그릴 수 있습니다.
  const params = useSearchParams();
  // 검색 조건을 보통 객체로 바꿔 넘깁니다.
  return <LocaleLinks query={Object.fromEntries(params.entries())} className={className} />;
}

/**
 * 언어 링크입니다. 검색 조건(useSearchParams)은 정적으로 그리는 화면에서 브라우저에서만 읽히므로,
 * 서버 HTML(Suspense 대기 화면)에는 검색 조건 없이 같은 모양으로 그려 둡니다.
 * 대기 화면이 비어 있으면 hydrate 뒤에 링크가 생기며 모바일 머리글이 두 줄이 되어 본문이 밀립니다(CLS: 화면 밀림 지표).
 */
export function LocaleLinks({ query = {}, className }: { query?: Record<string, string>; className?: string }) {
  // 'Header' 묶음의 번역을 읽습니다.
  const t = useTranslations('Header');
  // 지금 화면의 언어입니다.
  const locale = useLocale();
  // 언어 경로(/en)를 뺀 지금 주소입니다.
  const pathname = usePathname();
  // 빈 검색 조건을 넘기면 주소가 '/en?'처럼 물음표로 끝나므로, 조건이 있을 때만 붙입니다.
  const href = Object.keys(query).length > 0 ? { pathname, query } : pathname;

  return (
    // <nav>에 이름(aria-label)을 붙여, 화면 낭독기가 다른 내비게이션과 구분하게 합니다.
    <nav aria-label={t('languageNav')} className={className}>
      <ul className="flex items-center text-[0.8125rem] small-caps">
        {/* 지원 언어마다 링크를 하나씩 그립니다. */}
        {routing.locales.map((value, index) => (
          <li key={value} className="flex items-center">
            {/* 두 번째 언어부터는 앞에 가운뎃점을 찍습니다. 장식이라 화면 낭독기에는 숨깁니다. */}
            {index > 0 ? (
              <span aria-hidden="true" className="px-0.5 opacity-70">
                ·
              </span>
            ) : null}
            <a
              // 같은 주소의 다른 언어판 주소를 만듭니다.
              href={getPathname({ href, locale: value })}
              // 링크 글자가 어떤 언어인지 알립니다.
              lang={value}
              // 링크가 가리키는 문서의 언어를 알립니다.
              hrefLang={value}
              // 지금 언어인 링크에 표시합니다. 색·밑줄뿐 아니라 화면 낭독기에도 "현재"로 읽힙니다.
              aria-current={value === locale ? 'true' : undefined}
              className={cn(
                // min-h-11(44px)로 누르기 좋은 크기를 지킵니다.
                'inline-flex min-h-11 items-center px-1.5 text-current opacity-70 hover:opacity-100 sm:px-2',
                // 지금 언어는 밑줄을 긋고 또렷하게 보입니다.
                value === locale && 'underline decoration-1 underline-offset-8 opacity-100',
              )}
            >
              {value === 'ko' ? t('korean') : t('english')}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
