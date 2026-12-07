// Suspense: 자식이 준비될 때까지 대신 보여 줄 화면(fallback)을 정하는 경계입니다.
import { Suspense } from 'react';
// 번역을 읽는 훅입니다. 이 파일은 'use client'가 없는 서버 컴포넌트라 HTML만 내려가고 JS는 보내지 않습니다.
import { useTranslations } from 'next-intl';

// 언어 링크입니다. LocaleSwitch는 검색 조건까지 유지하고, LocaleLinks는 서버 HTML용 같은 모양입니다.
import { LocaleLinks, LocaleSwitch } from '@/features/switch-locale';
// 언어 경로를 붙여 주는 Link입니다.
import { Link } from '@/shared/i18n';
// 큰 칼날 표식입니다.
import { BladeEmblem } from '@/shared/ui';

// 세 칸의 작은 제목이 함께 쓰는 클래스입니다. 여러 번 쓰는 클래스는 상수로 빼 둡니다.
const titleClassName = 'text-[0.8125rem] font-medium uppercase';
// 출처 표기 속 긴 주소 링크의 클래스입니다. break-all로 좁은 화면에서 줄이 넘치지 않게 합니다.
const creditLink = 'break-all underline underline-offset-2 hover:text-white';
// 바닥글 링크의 클래스입니다. min-h-11(44px)로 누르기 좋은 크기를 지킵니다.
const linkClassName = 'inline-flex min-h-11 items-center underline-offset-4 hover:underline';

/**
 * 남색 바닥글입니다: 위는 상점 소개(왼쪽)와 칼날 표식(오른쪽) 반반, 가운데 관세 안내 띠, 아래 세 칸 링크.
 * 흰 글자는 남색 바탕에서 대비 13.9:1, 흐린 글자(#c3cad4)는 9.4:1입니다(기준 4.5:1 이상).
 */
export function SiteFooter() {
  // 'Footer' 묶음의 번역을 읽습니다.
  const t = useTranslations('Footer');
  return (
    // <footer>는 "바닥글" 랜드마크입니다. 인쇄할 때는 숨깁니다(print:hidden).
    <footer className="bg-navy text-white print:hidden">
      {/* 윗부분: 넓은 화면(md 이상)에서 두 칸으로 나눕니다. */}
      <div className="grid border-b border-white/15 md:grid-cols-2">
        <div className="grid content-start gap-4 px-4 py-12 text-sm sm:px-9 sm:py-16">
          {/* 상점 이름은 영어라 lang="en"을 붙입니다. */}
          <p lang="en" className="text-xl uppercase">
            Sword &amp; Blade Armoury
          </p>
          {/* 포트폴리오용 가상 쇼핑몰이라는 안내입니다. */}
          <p className="max-w-lg leading-relaxed">{t('disclaimer')}</p>
        </div>
        {/* 칼날 표식은 장식이라 화면 낭독기에서 숨깁니다. 홈 색(--mark-groove)은 바탕색과 같게 줍니다. */}
        <div aria-hidden="true" className="grid min-h-56 place-items-center bg-[#1b3658]">
          <BladeEmblem className="h-40 w-40 text-white/85 [--mark-groove:#1b3658]" />
        </div>
      </div>
      {/* 가운데: 관세 안내 띠입니다. */}
      <div className="grid gap-2 border-b border-white/15 px-4 py-12 sm:px-9">
        <p className="text-lg uppercase">{t('customsTitle')}</p>
        <p className="max-w-3xl text-sm leading-relaxed text-[#c3cad4]">{t('customs')}</p>
      </div>
      {/* 아랫부분: 넓은 화면(sm 이상)에서 세 칸으로 나눕니다. */}
      <div className="grid gap-8 px-4 pt-12 pb-16 text-sm sm:grid-cols-3 sm:px-9">
        {/* 첫째 칸: 주문 관련 링크입니다. */}
        <div className="grid content-start gap-2">
          <p className={titleClassName}>{t('ordersTitle')}</p>
          <p>
            <Link href="/orders/lookup" className={linkClassName}>
              {t('orderLookup')}
            </Link>
          </p>
        </div>
        {/* 둘째 칸: 어드민으로 가는 링크입니다. */}
        <div className="grid content-start gap-2">
          <p className={titleClassName}>{t('adminTitle')}</p>
          <p>
            {/* 어드민은 다른 앱(zone)이라 언어 경로 없이 일반 링크(<a>)로 이동합니다. 어드민은 한국어만 있어 hrefLang="ko"를 붙입니다. */}
            <a href="/admin" hrefLang="ko" className={linkClassName}>
              {t('adminLink')}
            </a>
            <span className="text-[#c3cad4]">{t('adminNote')}</span>
          </p>
        </div>
        {/* 셋째 칸: 소개와 출처 표기, 언어 링크입니다. */}
        <div className="grid content-start gap-2">
          <p className={titleClassName}>{t('aboutTitle')}</p>
          <p lang="en" className="text-[#c3cad4]">
            {t('tagline')}
          </p>
          {/* 3D 모델 CC-BY-4.0 출처 표기입니다(라이선스 의무라 지우면 안 됩니다). &quot;는 JSX에서 큰따옴표를 적는 방법입니다. */}
          <p lang="en" className="text-[0.75rem] leading-relaxed text-[#c3cad4]">
            This work is based on &quot;Excalibur - Fate/Grand Order&quot; (
            <a
              className={creditLink}
              href="https://sketchfab.com/3d-models/excalibur-fategrand-order-21b24182fdbd46dc9d44ff3d1d00d660"
            >
              https://sketchfab.com/3d-models/excalibur-fategrand-order-21b24182fdbd46dc9d44ff3d1d00d660
            </a>
            ) by Beto Alarcon (
            <a className={creditLink} href="https://sketchfab.com/betabel">
              https://sketchfab.com/betabel
            </a>
            ) licensed under CC-BY-4.0 (
            <a className={creditLink} href="http://creativecommons.org/licenses/by/4.0/">
              http://creativecommons.org/licenses/by/4.0/
            </a>
            )
          </p>
          {/* 좁은 화면 머리글에는 언어 링크가 없으므로 여기서도 바꿀 수 있게 합니다. */}
          {/* LocaleSwitch는 브라우저에서만 검색 조건을 읽으므로, 서버 HTML에는 fallback(같은 모양의 링크)이 그려집니다. */}
          <Suspense fallback={<LocaleLinks className="-ml-2" />}>
            <LocaleSwitch className="-ml-2" />
          </Suspense>
        </div>
      </div>
    </footer>
  );
}
