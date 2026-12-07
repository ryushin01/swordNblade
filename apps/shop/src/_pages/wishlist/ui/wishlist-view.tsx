// 'use client': 브라우저에 저장된 찜 목록을 읽어 그리는 클라이언트 컴포넌트입니다.
'use client';

// 고른 정렬 방식을 기억합니다.
import { useState } from 'react';
// 언어와 번역을 읽는 훅입니다.
import { useLocale, useTranslations } from 'next-intl';

// 번역 함수·진열대 칸·도검 목록 훅입니다.
import { filterSwords, localizeForLocale, type SwordSort, SwordTile, useSwords } from '@/entities/sword';
// 찜 저장소와 불러오기 훅입니다.
import { useWishlistHydrated, useWishlistStore } from '@/entities/wishlist';
// 정렬 방식을 고르는 셀렉트입니다.
import { SwordSortSelect } from '@/features/sort-swords';
// 언어 경로를 붙여 주는 Link입니다.
import { Link } from '@/shared/i18n';
// 분 단위의 '지금'입니다(할인가 계산).
import { useNow } from '@/shared/lib/use-now';
// 항목을 지울 때 초점을 지키는 훅과, 지우기 버튼 표시 이름입니다.
import { REMOVE_CONTROL_ATTRIBUTE, useRemovalFocus } from '@/shared/lib/use-removal-focus';
// shadcn/ui 버튼입니다.
import { Button } from '@/shared/ui';

// 언어 타입입니다.
import type { Locale } from '@snb/domain';

/**
 * 찜한 도검 목록입니다. 칸은 링크라서 찜 해제 버튼은 칸 바깥(아래)에 둡니다.
 * (링크 안에 버튼을 넣으면 HTML 규칙에 어긋나고 키보드·화면 낭독기에서 동작이 꼬입니다.)
 */
export function WishlistView() {
  // 번역과 화면 언어입니다.
  const t = useTranslations('Wishlist');
  const locale = useLocale() as Locale;
  // 저장된 찜 목록을 불러왔는지입니다.
  const hydrated = useWishlistHydrated();
  // 찜한 id 목록과 찜/해제 함수입니다.
  const ids = useWishlistStore((state) => state.ids);
  const toggle = useWishlistStore((state) => state.toggle);
  // 전체 도검 목록입니다. 찜에는 id만 있어 여기서 도검 정보를 찾습니다.
  const { data, isError, refetch } = useSwords();
  // 찜을 빼면 다음 칸의 빼기 버튼으로, 모두 빼면 빈 목록 안내로 초점을 옮깁니다.
  const { fallbackRef, beforeRemove } = useRemovalFocus<HTMLParagraphElement>();
  // 고른 정렬 방식입니다. 처음에는 찜한 순서 그대로입니다.
  const [sort, setSort] = useState<SwordSort>('recommended');
  // 가격순은 지금 시각의 판매가(할인 적용)로 비교합니다.
  const now = useNow();

  // 도검을 받지 못했고 보여 줄 옛 값도 없는 경우입니다.
  if (isError && !data) {
    return (
      <div role="alert" className="grid justify-items-center gap-4 py-16 text-center">
        <p>{t('loadError')}</p>
        {/* 다시 시도 버튼입니다. */}
        <Button variant="outline" className="rounded-sm" onClick={() => void refetch()}>
          {t('retry')}
        </Button>
      </div>
    );
  }

  // 찜이나 도검을 아직 불러오는 중입니다.
  if (!hydrated || !data) {
    return (
      <p role="status" className="py-16 text-center text-ink-muted">
        {t('loading')}
      </p>
    );
  }

  // 찜한 순서대로 모으고, 어드민에서 지운 도검은 뺍니다(flatMap에서 빈 배열을 돌려주면 빠짐).
  const wished = ids.flatMap((id) => {
    const sword = data.find((item) => item.id === id);
    return sword ? [localizeForLocale(sword, locale)] : [];
  });
  // 고른 방식으로 정렬합니다. 'recommended'(찜한 순)면 순서를 바꾸지 않습니다.
  const swords = filterSwords(wished, { sort, now });

  // 찜한 도검이 없습니다.
  if (swords.length === 0) {
    return (
      <div className="grid justify-items-center gap-4 py-16 text-center">
        {/* 마지막 찜을 뺐을 때 초점이 올 자리입니다. */}
        <p ref={fallbackRef} tabIndex={-1}>
          {t('empty')}
        </p>
        <Link href="/" className="inline-flex min-h-11 items-center underline underline-offset-4">
          {t('browse')}
        </Link>
      </div>
    );
  }

  return (
    <>
      {/* 몇 점인지 알려 줍니다. role="status"라 개수가 바뀌면 화면 낭독기가 읽어 줍니다. */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 pb-3 sm:px-8">
        <p role="status" className="text-sm text-ink-muted">
          {t('count', { count: swords.length })}
        </p>
        {/* 정렬 고르기입니다. 한 점뿐이면 정렬할 것이 없어 보여 주지 않습니다. */}
        {swords.length > 1 ? (
          <SwordSortSelect id="wishlist-sort" value={sort} onChange={setSort} defaultLabel={t('sortDefault')} />
        ) : null}
      </div>
      <ul
        // 목록의 이름을 화면 제목(h1)에서 빌려 옵니다.
        aria-labelledby="wishlist-title"
        className="grid grid-cols-2 border-l border-t border-line md:grid-cols-3 xl:grid-cols-4"
      >
        {swords.map((sword) => (
          <li key={sword.id} className="grid border-b border-r border-line">
            {/* 진열대 칸(상세로 가는 링크)입니다. 이 목록은 칸마다 테두리가 있어, 이름·가격 줄(칸의 마지막 줄)에 좌우·아래 여백을 줘 */}
            {/* 글자가 테두리에 붙지 않게 합니다. `[&>span:last-child]`는 "이 요소의 마지막 자식 span"을 고르는 Tailwind 문법입니다. */}
            <SwordTile sword={sword} className="[&>span:last-child]:px-3 [&>span:last-child]:pb-3" />
            {/* 찜 해제 버튼입니다. */}
            <button
              type="button"
              // 다음·앞 칸의 같은 버튼을 찾기 위한 표시를 붙입니다.
              {...{ [REMOVE_CONTROL_ATTRIBUTE]: '' }}
              onClick={(event) => {
                // 버튼이 사라지기 전에 초점을 옮기고,
                beforeRemove(event.currentTarget);
                // 찜에서 뺍니다(toggle: 있으면 빼고 없으면 넣음).
                toggle(sword.id);
              }}
              className="min-h-11 border-t border-line px-2 text-sm hover:bg-wall-raised"
            >
              {/* 버튼 이름에 도검 이름을 넣어 어느 도검을 빼는지 알립니다. */}
              {t('remove', { name: sword.name })}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
