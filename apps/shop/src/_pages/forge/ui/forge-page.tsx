// 대기 화면 경계입니다.
import { Suspense } from 'react';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import { DEFAULT_DESIGN } from '@/entities/forge';
import { type AppLocale, languageAlternates } from '@/shared/i18n';

import { ForgeFromUrl, ForgeView } from './forge-view';

import type { Metadata } from 'next';

type Params = Promise<{ locale: string }>;

/** 이 화면의 <title>·설명과 언어별 주소를 만듭니다. */
export async function generateForgeMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  const meta = await getTranslations({ locale, namespace: 'Meta' });
  const t = await getTranslations({ locale, namespace: 'Forge' });
  return {
    title: meta('forge'),
    description: t('intro'),
    alternates: languageAlternates('/forge', locale as AppLocale),
  };
}

/** 대장간: 부품을 골라 나만의 검을 만드는 화면입니다. 고른 설계는 주소(?shape=…)에 남습니다. */
export async function ForgePage({ params }: { params: Params }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('Forge');
  return (
    <div className="mx-auto grid w-full max-w-[90rem] gap-8 px-4 py-12 sm:px-8">
      <div className="grid justify-items-center gap-3 text-center">
        <h1 className="text-carved text-3xl">{t('title')}</h1>
        <p className="max-w-xl text-ink-muted">{t('intro')}</p>
      </div>
      {/* 주소는 브라우저에서 읽습니다. 서버 HTML에는 처음 설계가 그려져 자바스크립트 전에도 화면이 비지 않습니다. */}
      <Suspense fallback={<ForgeView initialDesign={DEFAULT_DESIGN} />}>
        <ForgeFromUrl />
      </Suspense>
    </div>
  );
}
