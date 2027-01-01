import { getTranslations, setRequestLocale } from 'next-intl/server';

import { type Locale } from '@snb/domain';
import { SEED_SWORDS } from '@snb/mocks';
import { SwordRelief } from '@snb/sword-art';

import { TALES } from '@/entities/tale';
import { type AppLocale, languageAlternates, Link } from '@/shared/i18n';

import type { Metadata } from 'next';

type Params = Promise<{ locale: string }>;

/** 이 화면의 <title>·설명과 언어별 주소를 만듭니다. */
export async function generateTalesMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Tales' });
  return { title: t('title'), description: t('intro'), alternates: languageAlternates('/tales', locale as AppLocale) };
}

/** 검마다 얽힌 싸움과 전설을 시대순으로 늘어놓은 화면입니다. 서버에서만 그려 이 화면을 위한 JS가 없습니다. */
export async function TalesPage({ params }: { params: Params }) {
  const { locale: value } = await params;
  setRequestLocale(value);
  const locale = value as Locale;
  const t = await getTranslations('Tales');
  return (
    <div className="mx-auto grid w-full max-w-[90rem] gap-10 px-4 py-12 sm:px-9">
      <div className="grid justify-items-center gap-3 text-center">
        <h1 className="text-carved text-3xl">{t('title')}</h1>
        <p className="max-w-xl text-ink-muted">{t('intro')}</p>
      </div>
      <ol className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {TALES.map((tale) => {
          const sword = SEED_SWORDS.find((item) => item.slug === tale.swords[0]);
          return (
            <li key={tale.slug}>
              <Link href={`/tales/${tale.slug}`} className="group grid gap-3">
                <span className="grid place-items-center bg-wall-sunk transition-colors group-hover:bg-glow">
                  {/* 제목이 글자로 있으므로 그림은 장식입니다. */}
                  {sword ? <SwordRelief art={sword.art} pigment={0.72} className="aspect-[4/3] w-full p-4" /> : null}
                </span>
                <span className="text-sm text-ink-muted">
                  {tale.when[locale]} · {tale.where[locale]}
                </span>
                <span className="text-xl text-carved underline-offset-4 group-hover:underline">
                  {tale.title[locale]}
                </span>
                <span className="leading-relaxed text-ink-muted">{tale.lead[locale]}</span>
                <span className="text-sm">{t(tale.kind)}</span>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
