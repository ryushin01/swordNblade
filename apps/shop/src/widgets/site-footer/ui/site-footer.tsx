import { Suspense } from 'react';
import { useTranslations } from 'next-intl';

import { LocaleLinks, LocaleSwitch } from '@/features/switch-locale';
import { Link } from '@/shared/i18n';
import { BladeEmblem } from '@/shared/ui';

const titleClassName = 'text-[0.8125rem] font-medium uppercase';
const creditLink = 'break-all underline underline-offset-2 hover:text-white';
const linkClassName = 'inline-flex min-h-11 items-center underline-offset-4 hover:underline';

/**
 * 남색 바닥글: 위는 상점 소개(왼쪽)와 칼날 표식(오른쪽) 반반, 가운데 관세 안내 띠, 아래 세 칸 링크.
 * 흰 글자는 남색 바탕에서 13.9:1, 흐린 글자(#c3cad4)는 9.4:1입니다.
 */
export function SiteFooter() {
  const t = useTranslations('Footer');
  return (
    <footer className="bg-navy text-white print:hidden">
      <div className="grid border-b border-white/15 md:grid-cols-2">
        <div className="grid content-start gap-4 px-4 py-12 text-sm sm:px-9 sm:py-16">
          <p lang="en" className="text-xl uppercase">
            Sword &amp; Blade Armoury
          </p>
          <p className="max-w-lg leading-relaxed">{t('disclaimer')}</p>
        </div>
        <div aria-hidden="true" className="grid min-h-56 place-items-center bg-[#1b3658]">
          <BladeEmblem className="h-40 w-40 text-white/85 [--mark-groove:#1b3658]" />
        </div>
      </div>
      <div className="grid gap-2 border-b border-white/15 px-4 py-12 sm:px-9">
        <p className="text-lg uppercase">{t('customsTitle')}</p>
        <p className="max-w-3xl text-sm leading-relaxed text-[#c3cad4]">{t('customs')}</p>
      </div>
      <div className="grid gap-8 px-4 pt-12 pb-16 text-sm sm:grid-cols-3 sm:px-9">
        <div className="grid content-start gap-2">
          <p className={titleClassName}>{t('ordersTitle')}</p>
          <p>
            <Link href="/orders/lookup" className={linkClassName}>
              {t('orderLookup')}
            </Link>
          </p>
        </div>
        <div className="grid content-start gap-2">
          <p className={titleClassName}>{t('adminTitle')}</p>
          <p>
            {/* 어드민은 다른 앱(zone)이라 언어 경로 없이 일반 링크로 이동합니다. */}
            <a href="/admin" hrefLang="ko" className={linkClassName}>
              {t('adminLink')}
            </a>
            <span className="text-[#c3cad4]">{t('adminNote')}</span>
          </p>
        </div>
        <div className="grid content-start gap-2">
          <p className={titleClassName}>{t('aboutTitle')}</p>
          <p lang="en" className="text-[#c3cad4]">
            {t('tagline')}
          </p>
          {/* 3D 모델 CC-BY-4.0 출처 표기(라이선스 의무) */}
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
          {/* 좁은 화면 머리글에는 언어 링크가 없으므로 여기서도 바꿀 수 있게 합니다(서버 HTML에도 그려짐). */}
          <Suspense fallback={<LocaleLinks className="-ml-2" />}>
            <LocaleSwitch className="-ml-2" />
          </Suspense>
        </div>
      </div>
    </footer>
  );
}
