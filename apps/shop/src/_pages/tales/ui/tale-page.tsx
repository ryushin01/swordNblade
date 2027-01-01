import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import { type Locale } from '@snb/domain';
import { SEED_SWORDS } from '@snb/mocks';
import { SwordRelief } from '@snb/sword-art';

import { localizeForLocale } from '@/entities/sword';
import { TALES } from '@/entities/tale';
import { type AppLocale, languageAlternates, Link } from '@/shared/i18n';
import { OrnamentHeading } from '@/shared/ui';

import type { Metadata } from 'next';

type Params = Promise<{ locale: string; slug: string }>;

/** 이야기마다 미리 그릴 주소입니다. */
export const generateTaleStaticParams = () => TALES.map(({ slug }) => ({ slug }));

/** 이야기마다 다른 <title>·설명을 만듭니다. */
export async function generateTaleMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, slug } = await params;
  const tale = TALES.find((item) => item.slug === slug);
  if (!tale) return {};
  const title = tale.title[locale as Locale];
  const description = tale.lead[locale as Locale];
  return {
    title,
    description,
    alternates: languageAlternates(`/tales/${slug}`, locale as AppLocale),
    openGraph: { title, description },
  };
}

/** 검 이야기 한 편: 그림, 이야기, 나온 도검, 전하는 글, 앞뒤 이야기입니다. */
export async function TalePage({ params }: { params: Params }) {
  const { locale: value, slug } = await params;
  setRequestLocale(value);
  const locale = value as Locale;
  const t = await getTranslations('Tales');
  const index = TALES.findIndex((item) => item.slug === slug);
  const tale = TALES[index];
  if (!tale) notFound();
  const swords = tale.swords.flatMap((name) => SEED_SWORDS.filter((sword) => sword.slug === name));
  // 시대순으로 앞뒤 이야기입니다. 맨 앞과 맨 뒤에서는 한쪽만 있습니다.
  const neighbors = [
    { label: t('previous'), tale: TALES[index - 1] },
    { label: t('next'), tale: TALES[index + 1] },
  ];

  return (
    <article className="mx-auto grid w-full max-w-[90rem] gap-10 px-4 py-8 sm:px-9 lg:grid-cols-[minmax(0,1fr)_32rem] lg:gap-16 lg:py-12">
      <div className="lg:sticky lg:top-20 lg:self-start">
        <div className="grid place-items-center bg-wall-sunk">
          {swords[0] ? (
            <SwordRelief
              art={swords[0].art}
              label={t('reliefLabel', { name: localizeForLocale(swords[0], locale).name })}
              className="aspect-square w-full max-w-[min(100%,70svh)]"
            />
          ) : null}
        </div>
      </div>

      <div className="grid content-start gap-8">
        <header className="grid gap-3">
          <p className="text-sm text-ink-muted">
            {tale.when[locale]} · {tale.where[locale]}
          </p>
          <h1 className="text-4xl leading-tight text-carved">{tale.title[locale]}</h1>
          <p className="text-lg leading-relaxed">{tale.lead[locale]}</p>
          <p className="text-sm">
            <strong className="font-medium text-accent">{t(tale.kind)}</strong> · {t(`${tale.kind}Note`)}
          </p>
        </header>
        <div className="grid gap-5 leading-loose">
          {tale.body.map((paragraph) => (
            <p key={paragraph.ko}>{paragraph[locale]}</p>
          ))}
        </div>

        <section aria-labelledby="tale-swords" className="grid gap-2">
          <OrnamentHeading id="tale-swords">{t('swords')}</OrnamentHeading>
          <ul>
            {swords.map((source) => {
              const sword = localizeForLocale(source, locale);
              return (
                <li key={sword.id} className="flex flex-wrap items-center gap-x-3">
                  <Link
                    href={`/swords/${sword.slug}`}
                    className="inline-flex min-h-11 items-center underline underline-offset-4"
                  >
                    {sword.name}
                  </Link>
                  <span className="text-sm text-ink-muted">{sword.era}</span>
                </li>
              );
            })}
          </ul>
          {swords.length > 1 ? (
            <p>
              <Link
                href={{ pathname: '/compare', query: { a: swords[0]?.slug, b: swords[1]?.slug } }}
                className="inline-flex min-h-11 items-center text-sm underline underline-offset-4"
              >
                {t('compare')}
              </Link>
            </p>
          ) : null}
        </section>

        <section aria-labelledby="tale-sources" className="grid gap-2">
          <OrnamentHeading id="tale-sources">{t('sources')}</OrnamentHeading>
          <ul className="grid gap-1 text-sm text-ink-muted">
            {tale.sources.map((source) => (
              <li key={source.ko}>{source[locale]}</li>
            ))}
          </ul>
        </section>

        <nav aria-label={t('others')} className="grid gap-2 border-t border-line pt-4 text-sm sm:grid-cols-2">
          {neighbors.map(({ label, tale: neighbor }) =>
            neighbor ? (
              <Link key={label} href={`/tales/${neighbor.slug}`} className="group grid min-h-11 content-start gap-1">
                <span className="text-ink-muted">{label}</span>
                <span className="underline underline-offset-4">{neighbor.title[locale]}</span>
              </Link>
            ) : null,
          )}
          <Link href="/tales" className="inline-flex min-h-11 items-center underline underline-offset-4">
            {t('all')}
          </Link>
        </nav>
      </div>
    </article>
  );
}
