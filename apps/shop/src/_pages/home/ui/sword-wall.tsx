// 'use client': Mock API에서 도검을 받아 그리는 클라이언트 컴포넌트입니다.
'use client';

// 언어와 번역을 읽는 훅입니다.
import { useLocale, useTranslations } from 'next-intl';

// 목록 거르기·쪽 나누기·번역·진열대 칸·도검 목록 훅입니다.
import {
  filterSwords,
  localizeForLocale,
  paginate,
  type SwordSort,
  SwordTile,
  type SwordTileData,
  useSwords,
} from '@/entities/sword';
// 언어 경로를 붙여 주는 Link입니다.
import { Link } from '@/shared/i18n';
// 분 단위의 '지금'입니다(할인 여부 기준).
import { useNow } from '@/shared/lib/use-now';
// shadcn/ui 버튼입니다.
import { Button } from '@/shared/ui';

// 쪽 이동입니다.
import { Pagination } from './pagination';

// 타입만 가져옵니다.
import type { Locale, SwordCategory, SwordKind } from '@snb/domain';

// 진열대 격자의 클래스입니다. 좁은 화면 2열, md 3열, xl 4열. 로딩 뼈대와 실제 목록이 같은 격자를 써서 화면이 밀리지 않습니다.
const GRID =
  'mx-auto grid max-w-[90rem] grid-cols-2 gap-x-4 gap-y-8 px-4 sm:gap-x-9 sm:gap-y-12 sm:px-9 md:grid-cols-3 xl:grid-cols-4';

/**
 * 벽에 보여 줄 한 쪽입니다(칸들과 쪽 정보).
 */
export interface WallView {
  items: SwordTileData[];
  total: number;
  page: number;
  pages: number;
  from: number;
  to: number;
}

/**
 * 진열대처럼 칸 사이를 띄운 상품 목록(넓은 화면 4열)이 받는 props입니다.
 */
interface SwordWallProps {
  category?: SwordCategory;
  q: string;
  sort: SwordSort;
  kind?: SwordKind;
  // 할인 중인 도검만 볼지입니다.
  sale: boolean;
  // 1부터 시작하는 쪽 번호입니다.
  page: number;
  // 서버가 시드로 먼저 그린 지금 쪽입니다. Mock API 값이 오면 바뀝니다.
  initialView?: WallView;
  // 목록의 이름으로 쓸 제목 요소의 id입니다.
  labelledBy: string;
}

/**
 * 검의 회랑의 도검 목록입니다. 서버가 그린 쪽을 먼저 보여 주고, Mock API 값이 오면 같은 조건으로 다시 계산해 바꿉니다.
 */
export function SwordWall({ category, q, sort, kind, sale, page, initialView, labelledBy }: SwordWallProps) {
  // 번역과 화면 언어입니다.
  const t = useTranslations('Home');
  const compare = useTranslations('Compare');
  const locale = useLocale() as Locale;
  // 분류의 도검 목록입니다.
  const { data, isError, refetch } = useSwords(category);
  // 지금 시각입니다. 분이 바뀌어 할인이 시작·끝나면 목록도 다시 계산됩니다.
  const now = useNow();
  // 보여 줄 쪽: Mock API 값이 있으면 그것으로 거르고 정렬해 쪽을 자르고, 아직 없으면 서버가 준 쪽을 씁니다.
  // 결과를 state에 넣지 않고 렌더할 때마다 계산합니다(조건이 바뀌면 저절로 바뀜).
  const shown: WallView | undefined = data
    ? paginate(
        filterSwords(
          data.map((sword) => localizeForLocale(sword, locale)),
          { q, sort, kind, sale, now },
        ),
        page,
      )
    : initialView;

  // 받지 못했고 보여 줄 것도 없으면 오류와 다시 시도 버튼을 보여 줍니다.
  if (isError && !shown) {
    return (
      <div role="alert" className="grid justify-items-center gap-4 px-4 py-24 text-center">
        <p>{t('loadError')}</p>
        <Button variant="outline" className="rounded-sm" onClick={() => void refetch()}>
          {t('retry')}
        </Button>
      </div>
    );
  }

  // 아직 받는 중이고 보여 줄 것도 없으면 칸 모양의 뼈대(스켈레톤) 8개를 보여 줍니다. 실제 칸과 같은 비율이라 화면이 밀리지 않습니다.
  if (!shown) {
    return (
      <div role="status" aria-busy="true" className={GRID}>
        {/* 화면 낭독기에는 "불러오는 중" 글자로 알립니다. */}
        <p className="sr-only">{t('loading')}</p>
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} className="aspect-[4/5] animate-pulse bg-wall-sunk/60" />
        ))}
      </div>
    );
  }

  // 쪽 링크와 검색어 지우기에 지금 조건을 그대로 넘깁니다(기본값은 주소에 남기지 않음).
  const withoutQuery: Record<string, string> = {
    ...(category ? { category } : {}),
    ...(kind ? { kind } : {}),
    ...(sale ? { sale: '1' } : {}),
    ...(sort !== 'recommended' ? { sort } : {}),
  };
  // 검색어가 있으면 조건에 더합니다.
  const query = q ? { ...withoutQuery, q } : withoutQuery;
  // 검색어만 뺀 주소입니다('검색어 지우기' 링크).
  const resetHref = { pathname: '/' as const, query: withoutQuery };
  // 결과 수 문구에 넣을 값들입니다.
  const counts = { q, count: shown.total, from: shown.from, to: shown.to };
  // 쪽이 여러 개면 '25–48 / 374' 식으로, 하나면 총 개수만 알립니다. 검색어가 있으면 검색어를 넣은 문구를 씁니다.
  const status =
    shown.pages > 1 ? t(q ? 'resultPageStatus' : 'pageStatus', counts) : t(q ? 'resultCount' : 'count', counts);

  return (
    <>
      {/* 최신 값을 못 받아 서버가 그린 목록을 보여 주는 중이면 알리고 다시 받을 수 있게 합니다. */}
      {isError && !data ? (
        <div role="alert" className="mx-auto flex max-w-[90rem] flex-wrap items-center gap-3 px-4 pb-3 text-sm sm:px-9">
          <p>{t('loadError')}</p>
          <Button variant="outline" className="min-h-11 rounded-sm" onClick={() => void refetch()}>
            {t('retry')}
          </Button>
        </div>
      ) : null}
      <div className="mx-auto flex max-w-[90rem] flex-wrap items-center justify-between gap-x-4 px-4 pb-4 text-[0.8125rem] text-ink-muted sm:px-9">
        {/* 결과 수입니다. role="status"라 조건이 바뀌어 수가 달라지면 화면 낭독기가 읽어 줍니다. */}
        <p role="status">
          {status}
          {/* 검색어가 있으면 지우는 링크를 붙입니다. */}
          {q ? (
            <>
              {' · '}
              <Link href={resetHref} className="underline underline-offset-4">
                {t('clearQuery')}
              </Link>
            </>
          ) : null}
        </p>
        {/* 연표와 비교 화면으로 가는 링크입니다. */}
        <span className="flex flex-wrap gap-x-4">
          <Link href="/timeline" className="inline-flex min-h-11 items-center uppercase hover:text-ink">
            {compare('timelineLink')}
          </Link>
          <Link href="/compare" className="inline-flex min-h-11 items-center uppercase hover:text-ink">
            {compare('navLink')}
          </Link>
        </span>
      </div>
      {/* 결과가 없으면 이유에 맞는 안내를, 있으면 목록을 그립니다. */}
      {shown.total === 0 ? (
        <p className="px-4 py-24 text-center">
          {q ? t('emptyQuery', { q }) : sale ? t('emptySale') : t('emptyCategory')}
        </p>
      ) : (
        <ul aria-labelledby={labelledBy} className={GRID}>
          {/* 칸마다 진열대 칸을 그립니다. */}
          {shown.items.map((sword) => (
            <li key={sword.id}>
              <SwordTile sword={sword} />
            </li>
          ))}
        </ul>
      )}
      {/* 쪽 이동입니다. 한 쪽뿐이면 스스로 그리지 않습니다. */}
      <Pagination page={shown.page} pages={shown.pages} query={query} />
    </>
  );
}
