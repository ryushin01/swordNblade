// 서버 컴포넌트에서 번역을 읽고 이번 렌더의 언어를 정합니다.
import { getTranslations, setRequestLocale } from 'next-intl/server';

// 언어 타입입니다.
import { type Locale } from '@snb/domain';
// 시드 도검입니다. 서버에서 먼저 그릴 때 씁니다(브라우저 번들에는 들어가지 않음).
import { SEED_SWORDS } from '@snb/mocks';

// 도검을 화면 언어로 바꾸는 함수입니다.
import { localizeForLocale } from '@/entities/sword';
// 이 도검이 나오는 검 이야기를 찾는 함수입니다.
import { taleOf } from '@/entities/tale';
// 언어 타입과 언어별 주소 메타데이터 함수입니다.
import { type AppLocale, languageAlternates } from '@/shared/i18n';
// 정적 배포의 자리표시 글자입니다.
import { ROUTE_ID_PLACEHOLDER } from '@/shared/lib';

// 구조화 데이터와 공유 이미지 주소를 만드는 함수입니다.
import { productJsonLd, swordOgImage } from '../lib/product-json-ld';
// 상세 화면 본체(클라이언트 컴포넌트)입니다.
import { SwordDetail } from './sword-detail';

// 메타데이터 타입입니다.
import type { Metadata } from 'next';

// 주소의 [locale]과 [slug] 값입니다.
type Params = Promise<{ locale: string; slug: string }>;

/**
 * 도검마다 다른 <title>·설명·공유 미리보기를 만듭니다.
 */
export async function generateSwordMetadata({ params }: { params: Params }): Promise<Metadata> {
  // 주소의 언어와 도검 이름을 꺼냅니다.
  const { locale, slug } = await params;
  // 시드에서 이 도검을 찾습니다.
  const seed = SEED_SWORDS.find((item) => item.slug === slug);
  // 한국어·영어 주소 쌍입니다.
  const alternates = languageAlternates(`/swords/${slug}`, locale as AppLocale);
  if (!seed) {
    // 시드에 없는 주소는 어드민에서 만든 도검(브라우저에만 있음)이거나 없는 도검이라 서버 HTML에는 내용이 없습니다.
    // 검색 엔진이 빈 화면을 올리지 않게 색인을 막습니다.
    const t = await getTranslations({ locale, namespace: 'Meta' });
    return { title: t('sword'), alternates, robots: { index: false } };
  }
  // 화면 언어로 바꾼 도검으로 제목·설명·공유 이미지를 채웁니다.
  const sword = localizeForLocale(seed, locale as Locale);
  return {
    title: sword.name,
    description: sword.summary,
    alternates,
    openGraph: { title: sword.name, description: sword.summary, images: [swordOgImage(sword.slug)] },
  };
}

/**
 * 시드에 있는 도검은 빌드할 때 언어마다 미리 그립니다. 어드민에서 새로 만든 도검은 브라우저에서 불러옵니다.
 * 정적 내보내기(STATIC_EXPORT=1)에서는 미리 만들지 않은 주소를 위해 자리표시 화면(swords/_)도 하나 만들고,
 * 호스팅이 없는 주소에 답하는 404.html로 쓰게 합니다(scripts/build-static.mjs). Next 서버로 빌드하면 쓰이지 않습니다.
 */
export function generateSwordStaticParams() {
  return [...SEED_SWORDS.map((sword) => sword.slug), ROUTE_ID_PLACEHOLDER].map((slug) => ({ slug }));
}

/**
 * 도검 상세 화면의 서버 쪽입니다.
 */
export async function SwordPage({ params }: { params: Params }) {
  // 주소의 언어와 도검 이름을 꺼내고, 이번 렌더의 언어를 정합니다.
  const { locale, slug } = await params;
  setRequestLocale(locale);
  // 서버에서는 시드로 먼저 그리고, 브라우저에서 Mock API 값(어드민에서 바꾼 값 포함)으로 바꿉니다.
  const initialSword = SEED_SWORDS.find((sword) => sword.slug === slug);
  // 글 전체가 브라우저로 가지 않게 주소와 제목만 넘깁니다.
  const tale = taleOf(slug);
  return (
    <>
      {/* 시드에 있는 도검이면 구조화 데이터(JSON-LD)를 함께 내보냅니다. */}
      {initialSword ? (
        <script
          type="application/ld+json"
          // dangerouslySetInnerHTML은 글자를 HTML로 그대로 넣는 위험한 기능입니다. 여기서는 우리가 만든 JSON이고, '<'를 바꿔 넣어 script가 닫히지 않게 했습니다.
          dangerouslySetInnerHTML={{ __html: productJsonLd(localizeForLocale(initialSword, locale as Locale), locale) }}
        />
      ) : null}
      {/* 상세 화면 본체에 서버가 찾은 도검을 처음 값으로 넘깁니다. */}
      <SwordDetail
        slug={slug}
        initialSword={initialSword}
        tale={tale ? { slug: tale.slug, title: tale.title[locale as Locale] } : undefined}
      />
    </>
  );
}
