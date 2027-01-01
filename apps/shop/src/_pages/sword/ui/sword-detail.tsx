// 'use client': Mock API에서 도검을 다시 받아 그리는 클라이언트 컴포넌트입니다.
'use client';

// 언어와 번역을 읽는 훅입니다.
import { useLocale, useTranslations } from 'next-intl';

// 분류·국가 이름, 관세 계산, 길이·무게 형식, 판매가 계산, 소지 허가 판정 함수와 타입입니다.
import {
  categoryLabel,
  countryName,
  estimateCustoms,
  formatLength,
  formatWeight,
  type Locale,
  priceOf,
  requiresPossessionPermit,
  type Sword,
} from '@snb/domain';

// 장바구니 저장소(배송 국가)입니다.
import { useCartStore } from '@/entities/cart';
// 번역 함수·판매가 컴포넌트·도검 한 점 훅입니다.
import { localizeForLocale, SwordPrice, useSword } from '@/entities/sword';
// 관세 예상액 표와 관세 설정 훅입니다.
import { CustomsBreakdown, useCustomsConfig } from '@/entities/tariff';
// 배송 국가 셀렉트입니다.
import { DestinationSelect } from '@/features/choose-destination';
// 지금 화면의 주소를 공유하는 버튼입니다(도검 비교와 함께 씀).
import { ShareButton } from '@/features/share-page';
// 실패 응답 오류 클래스입니다(404인지 구분).
import { ApiRequestError } from '@/shared/api';
// 언어 경로를 붙여 주는 Link입니다.
import { Link } from '@/shared/i18n';
// 정적 배포에서 주소의 이름을 브라우저에서 읽는 훅입니다.
import { useRouteId } from '@/shared/lib';
// 분 단위의 '지금'입니다.
import { useNow } from '@/shared/lib/use-now';
// 버튼·합계 알림·구역 제목입니다.
import { Button, LiveTotal, OrnamentHeading } from '@/shared/ui';

// 상세 화면을 이루는 조각들입니다. 이 화면에서만 써서 같은 슬라이스에 둡니다.
import { AddToCart } from './add-to-cart';
import { DiscountPeriod } from './discount-period';
import { RecentSwords } from './recent-swords';
import { RelatedSwords } from './related-swords';
import { Reviews } from './reviews';
import { SwordGallery } from './sword-gallery';
import { WishlistButton } from './wishlist-button';

/**
 * "불러오는 중" 안내입니다. 화면 높이의 70%를 차지해, 내용이 뜰 때 바닥글이 튀어 오르지 않게 합니다.
 */
function Loading() {
  const t = useTranslations('Sword');
  return (
    <div aria-busy="true" className="grid min-h-[70vh] place-items-center">
      <p>{t('loading')}</p>
    </div>
  );
}

/** 이 도검이 나오는 검 이야기의 주소 이름과 제목입니다. */
interface TaleLink {
  slug: string;
  title: string;
}

interface SwordDetailProps {
  slug: string;
  initialSword?: Sword;
  tale?: TaleLink;
}

/**
 * 상세 화면의 입구입니다. 어드민에서 만든 도검처럼 미리 만들어 두지 않은 주소는 자리표시 화면이 열려,
 * 주소에서 slug를 읽습니다(shared/lib의 useRouteId).
 */
export function SwordDetail({ slug, initialSword, tale }: SwordDetailProps) {
  // 실제 주소 이름입니다. 아직 모르면 빈 문자열입니다.
  const routeSlug = useRouteId(slug);
  // 알면 상세를, 모르면 불러오는 중을 그립니다.
  return routeSlug ? <SwordView slug={routeSlug} initialSword={initialSword} tale={tale} /> : <Loading />;
}

/**
 * 도검을 받아 상태(오류·불러오는 중·정상)에 맞는 화면을 고릅니다.
 */
function SwordView({ slug, initialSword, tale }: SwordDetailProps) {
  // 번역 묶음들입니다.
  const t = useTranslations('Sword');
  const common = useTranslations('Common');
  const errors = useTranslations('Error');
  // 도검을 읽습니다. 서버가 시드로 그린 값(initialSword)이 있으면 먼저 보여 주고 Mock API 값으로 바꿉니다.
  const { data: sword, isPending, error, refetch } = useSword(slug, initialSword);
  // 없는 도검(404)인지입니다.
  const notFound = error instanceof ApiRequestError && error.status === 404;

  // 다시 받지 못했어도(Mock API 시작 실패 등) 서버가 시드로 먼저 그린 상세가 있으면 지우지 않고 그대로 보여 줍니다.
  // 그래서 "없는 도검"이거나 "보여 줄 것이 전혀 없을 때"만 오류 화면으로 바꿉니다.
  if (error && (notFound || !sword)) {
    return (
      <div className="grid justify-items-center gap-4 px-4 py-32 text-center">
        <h1 className="text-2xl text-carved">{notFound ? t('notFound') : t('loadError')}</h1>
        <p className="flex flex-wrap items-center justify-center gap-4">
          {/* 없는 도검이 아니라 불러오지 못한 것이면(Mock API 시작 실패 등) 다시 시도할 수 있게 합니다. */}
          {notFound ? null : (
            <Button type="button" variant="outline" className="min-h-11 rounded-sm" onClick={() => void refetch()}>
              {errors('retry')}
            </Button>
          )}
          <Link href="/" className="inline-flex min-h-11 items-center underline underline-offset-4">
            {common('backToWall')}
          </Link>
        </p>
      </div>
    );
  }

  // 처음 받는 중이고 보여 줄 값도 없으면 불러오는 중입니다.
  if (isPending) return <Loading />;

  return (
    <>
      {/* 옛 값은 있는데 새로 받기에 실패했으면, 상세 위에 작은 안내와 다시 시도 버튼을 둡니다. */}
      {error ? (
        <div role="alert" className="mx-auto flex max-w-[90rem] flex-wrap items-center gap-3 px-4 pt-4 sm:px-9 text-sm">
          <p>{t('loadError')}</p>
          <Button type="button" variant="outline" className="min-h-11 rounded-sm" onClick={() => void refetch()}>
            {errors('retry')}
          </Button>
        </div>
      ) : null}
      {/* 도검 상세 본문입니다. */}
      <SwordDetailView sword={sword} tale={tale} />
    </>
  );
}

/**
 * 도검 상세 본문입니다: 왼쪽 갤러리(넓은 화면에서 고정), 오른쪽 이름·설명·제원·구매·관세·이야기, 아래 후기와 추천.
 */
// `sword: source`: 받은 값을 source라는 이름으로 씁니다. 화면 언어로 바꾼 값을 sword라고 부르기 위해서입니다.
function SwordDetailView({ sword: source, tale }: { sword: Sword; tale?: TaleLink }) {
  const tales = useTranslations('Tales');
  // 번역과 화면 언어입니다.
  const t = useTranslations('Sword');
  const locale = useLocale() as Locale;
  // 비교 화면의 링크 문구를 빌려 씁니다.
  const compare = useTranslations('Compare');
  // 이름·설명·이야기를 화면 언어로 바꿉니다. 한국어 이름(source.name)은 영어 화면의 부제로 씁니다.
  const sword = localizeForLocale(source, locale);
  // 소지 허가가 필요한 도검인지입니다.
  const permit = requiresPossessionPermit(sword.specs);

  return (
    <>
      {/* <article>: 그 자체로 완결된 내용(상품 하나)이라는 뜻입니다. 넓은 화면(lg)에서 두 칸으로 나눕니다. */}
      <article className="relief-scroll mx-auto grid max-w-[90rem] lg:grid-cols-[minmax(0,1fr)_28rem] lg:gap-8">
        {/* 갤러리 칸입니다. 넓은 화면에서는 sticky로 고정해, 오른쪽 글을 스크롤하는 동안 그림이 따라옵니다. */}
        <div className="relative py-4 lg:sticky lg:top-0 lg:h-[calc(100dvh-4.5rem)]">
          {/* 부조 그림의 대체 텍스트로 이름과 요약을 넘깁니다. */}
          <SwordGallery sword={sword} reliefLabel={t('reliefLabel', { name: sword.name, summary: sword.summary })} />
        </div>

        <div className="grid content-start gap-8 px-4 pb-16 pt-6 sm:px-8 lg:px-0 lg:pr-8 lg:pt-12">
          {/* 머리: 분류, 이름(h1), 다른 언어 이름, 시대와 출고지입니다. */}
          <header className="grid justify-items-center gap-2 text-center">
            <OrnamentHeading as="p" className="w-full">
              {categoryLabel(sword.category, locale)}
            </OrnamentHeading>
            <h1 className="font-sword text-4xl text-carved">{sword.name}</h1>
            <p className="small-caps text-ink-muted">
              {/* 한국어 화면에는 영문 이름을, 영어 화면에는 한국어 이름을 부제로 보여 줍니다. 언어가 다른 글자에는 lang을 붙입니다. */}
              {locale === 'ko' ? <span lang="en">{sword.nameEn}</span> : <span lang="ko">{source.name}</span>}
              {/* 원어 이름이 영어 이름과 같으면(Zweihänder, 판타지 창작품 등) 한 번만 보여 줍니다. */}
              {locale === 'ko' && sword.nameOriginal === sword.nameEn ? null : (
                <>
                  {' '}
                  · <span>{sword.nameOriginal}</span>
                </>
              )}
            </p>
            <p className="text-sm small-caps text-ink-muted">
              {t('origin', { era: sword.era, country: countryName(sword.origin, locale) })}
            </p>
          </header>

          {/* 요약과 설명입니다. */}
          <div className="grid gap-4 text-lg leading-relaxed">
            <p>{sword.summary}</p>
            <p className="text-base text-ink-muted">{sword.description}</p>
          </div>

          {/* 제원 구역입니다. 이름-값 쌍이라 설명 목록(dl)으로 씁니다. */}
          <section aria-labelledby="specs-title" className="grid gap-4">
            <OrnamentHeading id="specs-title">{t('specsTitle')}</OrnamentHeading>
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
              <dt className="text-ink-muted">{t('bladeLength')}</dt>
              <dd>{formatLength(sword.specs.bladeLength, locale)}</dd>
              <dt className="text-ink-muted">{t('totalLength')}</dt>
              <dd>{formatLength(sword.specs.totalLength, locale)}</dd>
              <dt className="text-ink-muted">{t('weight')}</dt>
              <dd>{formatWeight(sword.specs.weight, locale)}</dd>
              <dt className="text-ink-muted">{t('material')}</dt>
              <dd>{sword.specs.material}</dd>
              <dt className="text-ink-muted">{t('edge')}</dt>
              <dd>{sword.specs.edge === 'sharp' ? t('edgeSharp') : t('edgeBlunt')}</dd>
            </dl>
            {/* 소지·구매 관련 안내입니다. 도검의 성격에 따라 문구가 달라집니다. */}
            <p className="rounded-sm border border-line bg-wall-raised/60 p-3 text-sm">
              {/* 소지 허가가 필요한 진검입니다. */}
              {permit ? (
                <>
                  <strong className="font-semibold text-accent">{t('permitTitle')}</strong> · {t('permitBody')}
                </>
              ) : sword.specs.edge === 'sharp' ? (
                // 날이 선 15cm 미만 칼(장도·마키리·코즈카)은 장식용이 아니므로 따로 알립니다.
                <>
                  <strong className="font-semibold text-accent">{t('shortBladeTitle')}</strong> · {t('shortBladeBody')}
                </>
              ) : (
                // 그 밖(날이 없는 장식용)에는 분류에 따라 제목만 바꿉니다: 창작품·팬 재현품·전설 금속·일반 장식용.
                <>
                  <strong className="font-semibold text-accent">
                    {sword.category === 'fantasy'
                      ? t('originalTitle')
                      : sword.category === 'fiction'
                        ? t('fanTitle')
                        : sword.category === 'metal'
                          ? t('metalTitle')
                          : t('bluntTitle')}
                  </strong>{' '}
                  · {t('bluntBody')}
                </>
              )}
            </p>
          </section>

          {/* 구매 구역입니다: 가격과 재고, 할인 기간, 담기, 찜·공유·비교. */}
          <section aria-labelledby="buy-title" className="grid gap-4">
            <OrnamentHeading id="buy-title">{t('buyTitle')}</OrnamentHeading>
            <p className="flex flex-wrap items-baseline justify-between gap-x-4">
              <SwordPrice sword={sword} size="lg" />
              <span className="text-sm text-ink-muted">
                {/* 재고가 있으면 남은 수량을, 없으면 품절을 알립니다. */}
                {sword.stock > 0 ? t('stockLeft', { count: sword.stock }) : t('soldOut')}
              </span>
            </p>
            <DiscountPeriod sword={sword} className="-mt-2 text-sm text-ink-muted" />
            <AddToCart sword={sword} />
            <p className="flex flex-wrap items-center gap-3">
              <WishlistButton swordId={sword.id} />
              <ShareButton title={sword.name} text={sword.summary} />
              <Link
                // 이 도검을 첫 칸에 넣은 비교 화면으로 갑니다.
                href={{ pathname: '/compare', query: { a: sword.slug } }}
                className="inline-flex min-h-11 items-center text-sm underline underline-offset-4"
              >
                {compare('link')}
              </Link>
            </p>
          </section>

          {/* 이 도검 1점의 관세 예상입니다. */}
          <ItemCustoms sword={sword} />

          {/* 전해지는 이야기가 있을 때만 구역을 그립니다. */}
          {sword.stories.length > 0 ? (
            <section aria-labelledby="story-title" className="grid gap-4">
              <OrnamentHeading id="story-title">{t('storiesTitle')}</OrnamentHeading>
              {/* 시간 순서가 있는 목록이라 <ol>을 씁니다. 왼쪽 선이 연표의 줄기입니다. */}
              <ol className="grid gap-5 border-l border-line pl-5">
                {sword.stories.map((story) => (
                  // 이야기에는 id가 없어 시기와 글을 이어 key로 씁니다.
                  <li key={story.when + story.text} className="relative grid gap-1">
                    {/* 줄기 위의 작은 점입니다. 장식이라 숨깁니다. */}
                    <span
                      aria-hidden="true"
                      className="absolute -left-[1.6rem] top-2 size-2 rounded-full bg-line ring-4 ring-wall"
                    />
                    <span className="text-sm small-caps text-accent">{story.when}</span>
                    <p className="leading-relaxed">{story.text}</p>
                  </li>
                ))}
              </ol>
              {tale ? (
                <p>
                  <Link
                    href={`/tales/${tale.slug}`}
                    className="inline-flex min-h-11 items-center underline underline-offset-4"
                  >
                    {tales('swordLink', { title: tale.title })}
                  </Link>
                </p>
              ) : null}
            </section>
          ) : null}
        </div>
      </article>
      {/* 후기·추천·최근 본 도검입니다. id·slug는 언어와 상관없는 원래 값을 넘깁니다. */}
      <Reviews slug={source.slug} swordId={source.id} />
      <RelatedSwords sword={sword} />
      <RecentSwords swordId={source.id} relatedTo={sword} />
    </>
  );
}

/**
 * 이 상품 1점을 고른 국가로 보낼 때의 관세 예상입니다.
 */
function ItemCustoms({ sword }: { sword: Sword }) {
  // 번역 묶음입니다.
  const t = useTranslations('Sword');
  const customs = useTranslations('Customs');
  // 관세 설정입니다. 받기 전에는 undefined입니다.
  const { data: config } = useCustomsConfig();
  // 장바구니에서 고른 배송 국가를 함께 씁니다(여기서 바꾸면 장바구니에도 반영됨).
  const destination = useCartStore((state) => state.destination);
  // 관세는 실제로 내는 값(지금 판매가)에 붙습니다.
  const unitPrice = priceOf(sword, useNow()).price;
  // 설정을 받았으면 1점 기준으로 계산합니다. 렌더할 때마다 계산하므로 국가나 가격이 바뀌면 저절로 바뀝니다.
  const estimate = config
    ? estimateCustoms([{ origin: sword.origin, unitPrice, quantity: 1 }], destination, config)
    : null;

  return (
    <section aria-labelledby="customs-title" className="grid gap-4">
      <OrnamentHeading id="customs-title">{t('customsTitle')}</OrnamentHeading>
      {/* 설정을 받았으면 국가 고르기와 계산 결과를, 아직이면 안내를 보여 줍니다. */}
      {config && estimate ? (
        <>
          <DestinationSelect config={config} />
          <LiveTotal label={customs('total')} total={estimate.totals.total} />
          <CustomsBreakdown estimate={estimate} config={config} />
        </>
      ) : (
        <p className="text-ink-muted">{t('customsLoading')}</p>
      )}
    </section>
  );
}
