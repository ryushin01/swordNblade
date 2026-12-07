// 서버 컴포넌트에서 번역을 읽고 이번 렌더의 언어를 정합니다.
import { getTranslations, setRequestLocale } from 'next-intl/server';

// 분류 이름·역사 도검 판정 함수와 분류 목록입니다.
import { categoryLabel, isHistorical, type Locale, SWORD_CATEGORIES } from '@snb/domain';
// 시드 도검입니다. 서버 컴포넌트에서만 쓰여 브라우저 번들에 들어가지 않습니다.
import { SEED_SWORDS } from '@snb/mocks';

// 도검을 화면 언어로 바꾸는 함수입니다.
import { localizeForLocale } from '@/entities/sword';
// 언어 타입·언어별 주소 메타데이터·Link입니다.
import { type AppLocale, languageAlternates, Link } from '@/shared/i18n';

// 시기 구간과 시기 판정 함수입니다.
import { type PeriodKey, periodOf, PERIODS } from '../model/period';

// 메타데이터 타입입니다.
import type { Metadata } from 'next';

// 주소의 [locale] 값입니다.
type Params = Promise<{ locale: string }>;

/**
 * 이 화면의 <title>과 언어별 주소를 만듭니다.
 */
export async function generateTimelineMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Meta' });
  return { title: t('timeline'), alternates: languageAlternates('/timeline', locale as AppLocale) };
}

/**
 * 도검 연표입니다: 시대(행)와 지역(열)의 표. 시드 도검으로 서버에서 그려 자바스크립트 없이도 보입니다.
 * 'use client'가 없는 서버 컴포넌트라 이 화면을 위한 JS는 브라우저로 가지 않습니다.
 */
export async function TimelinePage({ params }: { params: Params }) {
  // 주소의 언어를 꺼내 이번 렌더의 언어로 정합니다.
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('Timeline');
  // 역사 도검이 있는 분류(지역)만 열로 씁니다. 신화·작품 속 검은 연표에 넣지 않습니다.
  const regions = SWORD_CATEGORIES.filter(isHistorical);
  // 역사 도검만 추립니다.
  const historical = SEED_SWORDS.filter((sword) => isHistorical(sword.category));
  // 표의 행: 시기 구간들과 마지막의 '미상'입니다.
  const rows: PeriodKey[] = [...PERIODS.map((period) => period.key), 'unknown'];

  return (
    <div className="mx-auto grid w-full max-w-[90rem] gap-8 px-4 py-12 sm:px-8">
      <div className="grid justify-items-center gap-3 text-center">
        {/* 화면의 제목과 안내 글입니다. */}
        <h1 className="text-carved text-3xl">{t('title')}</h1>
        <p className="max-w-xl text-ink-muted">{t('intro')}</p>
      </div>
      {/* 표가 넓어 가로로 스크롤합니다. 키보드로도 스크롤할 수 있게 초점을 받고(tabIndex={0}), 무엇인지 이름을 붙입니다. */}
      <div role="region" aria-label={t('scrollLabel')} tabIndex={0} className="overflow-x-auto">
        <table className="w-full min-w-[56rem] border-collapse text-left text-sm">
          {/* 표의 이름입니다(화면 낭독기용). */}
          <caption className="sr-only">{t('caption')}</caption>
          <thead>
            <tr className="border-b border-line">
              {/* 첫 열은 시기입니다. */}
              <th scope="col" className="w-32 p-3 font-normal text-ink-muted">
                {t('period')}
              </th>
              {/* 지역 이름이 열의 머리글입니다. */}
              {regions.map((region) => (
                <th key={region} scope="col" className="p-3 font-normal">
                  {categoryLabel(region, locale as Locale)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {/* 시기마다 한 줄을 그립니다. */}
            {rows.map((period) => {
              // 이 시기에 속하는 도검입니다.
              const swords = historical.filter((sword) => periodOf(sword.era) === period);
              // 도검이 없는 시기는 줄을 그리지 않습니다. map에서 null을 돌려주면 React는 아무것도 그리지 않습니다.
              if (swords.length === 0) return null;
              return (
                <tr key={period} className="border-b border-line align-top">
                  {/* 시기 이름이 행의 머리글입니다. */}
                  <th scope="row" className="p-3 font-normal text-ink-muted">
                    {t(period)}
                  </th>
                  {/* 지역마다 한 칸씩, 그 지역의 도검 이름을 목록으로 적습니다. */}
                  {regions.map((region) => (
                    <td key={region} className="p-3">
                      <ul className="grid gap-0.5">
                        {swords
                          .filter((sword) => sword.category === region)
                          .map((sword) => (
                            <li key={sword.id}>
                              {/* 도검 상세로 가는 링크입니다. min-h-6(24px)로 조작 크기를 지킵니다. */}
                              <Link
                                href={`/swords/${sword.slug}`}
                                className="inline-block min-h-6 py-0.5 underline underline-offset-4"
                              >
                                {/* 이름을 화면 언어로 바꿔 보여 줍니다. */}
                                {localizeForLocale(sword, locale as Locale).name}
                              </Link>
                            </li>
                          ))}
                      </ul>
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
