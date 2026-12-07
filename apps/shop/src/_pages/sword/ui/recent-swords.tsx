// 'use client': 브라우저에 저장된 최근 본 기록을 다루므로 클라이언트 컴포넌트입니다.
'use client';

// useEffect: 그린 뒤 실행(기록 남기기), useState: 지웠는지 상태.
import { useEffect, useState } from 'react';
// 언어와 번역을 읽는 훅입니다.
import { useLocale, useTranslations } from 'next-intl';

// 번역 함수·함께 볼 도검 고르기·진열대 칸·도검 목록 훅입니다.
import { filterSwords, localizeForLocale, relatedSwords, type SwordSort, SwordTile, useSwords } from '@/entities/sword';
// 정렬 방식을 고르는 셀렉트입니다.
import { SwordSortSelect } from '@/features/sort-swords';
// 분 단위의 '지금'입니다(할인가 계산).
import { useNow } from '@/shared/lib/use-now';
// persist 저장소를 마운트 뒤에 불러오는 훅입니다.
import { useStoreHydrated } from '@/shared/lib/use-store-hydrated';

// 최근 본 도검 저장소입니다.
import { useRecentStore } from '../model/recent-store';

// 타입만 가져옵니다.
import type { Locale, Sword } from '@snb/domain';

/**
 * ref 콜백입니다. 요소가 화면에 붙는 순간 React가 그 요소를 넘겨 부르고, 여기서 바로 초점을 줍니다.
 * "어떤 요소가 나타나면 초점 주기"는 useRef + useEffect 없이 이것 하나로 됩니다.
 * 컴포넌트 밖에 둔 이유: 렌더마다 새 함수가 되면 React가 ref가 바뀐 줄 알고 매번 다시 부르기 때문입니다.
 */
const focusOnMount = (node: HTMLElement | null) => {
  // 요소가 사라질 때는 null로 불리므로 `?.`로 건너뜁니다.
  node?.focus();
};

/**
 * 지금 보는 도검을 기록하고, 그 전에 본 도검을 보여 줍니다. 처음 온 사람에게는 아무것도 보이지 않습니다.
 * `relatedTo`: 위의 '함께 볼 도검'과 같은 도검은 화면 전환의 출발점으로 쓰지 않으려고 받습니다.
 */
export function RecentSwords({ swordId, relatedTo }: { swordId: string; relatedTo: Sword }) {
  // 번역과 화면 언어입니다.
  const t = useTranslations('Recent');
  const locale = useLocale() as Locale;
  // 저장된 기록을 불러왔는지입니다.
  const hydrated = useStoreHydrated(useRecentStore);
  // 기록된 id 목록과, 기록하기·지우기 함수입니다.
  const ids = useRecentStore((state) => state.ids);
  const record = useRecentStore((state) => state.record);
  const clear = useRecentStore((state) => state.clear);
  // 기록을 지웠는지입니다. 지우면 지우기 버튼이 사라지므로, 지웠다는 안내를 보여 주고 그리로 초점을 옮깁니다.
  const [cleared, setCleared] = useState(false);
  // 고른 정렬 방식입니다. 처음에는 최근 본 순서 그대로입니다.
  const [sort, setSort] = useState<SwordSort>('recommended');
  // 가격순은 지금 시각의 판매가(할인 적용)로 비교합니다.
  const now = useNow();
  // 전체 도검 목록입니다. 기록에는 id만 있어 여기서 도검 정보를 찾습니다.
  const { data } = useSwords();
  // 같은 분류의 도검입니다. RelatedSwords와 같은 질의라 다시 받지 않습니다(TanStack Query 캐시).
  const { data: sameCategory } = useSwords(relatedTo.category);
  // '함께 볼 도검'에 나오는 도검의 id 모음입니다. Set은 has()로 빠르게 찾을 수 있습니다.
  const relatedIds = new Set((sameCategory ? relatedSwords(relatedTo, sameCategory) : []).map((item) => item.id));

  // 저장된 기록을 불러온 뒤에 지금 도검을 기록합니다. 불러오기 전에 기록하면 저장돼 있던 기록을 덮어씁니다.
  // 다른 도검으로 이동해 swordId가 바뀌면 다시 기록합니다.
  useEffect(() => {
    if (hydrated) record(swordId);
  }, [hydrated, record, swordId]);

  // 보여 줄 도검: 지금 보는 도검을 빼고, 목록에서 정보를 찾아(없으면 빠짐), 앞에서 4점만 씁니다.
  const recent = hydrated
    ? ids
        .filter((id) => id !== swordId)
        .flatMap((id) => data?.find((sword) => sword.id === id) ?? [])
        .slice(0, 4)
    : [];
  // 고른 방식으로 정렬합니다. 'recommended'(최근 본 순)면 순서를 바꾸지 않습니다.
  const swords = filterSwords(recent, { sort, now });
  // 방금 기록을 지웠으면 제목과 "지웠습니다" 안내만 보여 줍니다.
  if (cleared) {
    return (
      <section aria-labelledby="recent-title" className="mx-auto max-w-[90rem] pb-12">
        <h2 id="recent-title" className="text-carved pb-6 text-center text-2xl">
          {t('title')}
        </h2>
        {/* 이 문단이 나타나는 순간 ref 콜백이 초점을 줍니다. tabIndex={-1}이 있어야 문단도 초점을 받을 수 있습니다. */}
        <p ref={focusOnMount} tabIndex={-1} className="text-center text-ink-muted">
          {t('cleared')}
        </p>
      </section>
    );
  }
  // 보여 줄 도검이 없으면(처음 온 사람) 아무것도 그리지 않습니다.
  if (swords.length === 0) return null;

  return (
    <section aria-labelledby="recent-title" className="mx-auto max-w-[90rem] pb-12">
      <h2 id="recent-title" className="text-carved pb-6 text-center text-2xl">
        {t('title')}
      </h2>
      {/* 기록 지우기 버튼입니다. */}
      <p className="-mt-4 pb-4 text-center">
        <button
          type="button"
          onClick={() => {
            // 저장소의 기록을 지우고, 지웠다는 화면으로 바꿉니다.
            clear();
            setCleared(true);
          }}
          className="inline-flex min-h-11 items-center px-2 text-sm text-ink-muted underline underline-offset-4 hover:text-ink"
        >
          {t('clear')}
        </button>
      </p>
      {/* 정렬 고르기입니다. 한 점뿐이면 정렬할 것이 없어 보여 주지 않습니다. */}
      {swords.length > 1 ? (
        <div className="flex justify-center pb-4">
          <SwordSortSelect id="recent-sort" value={sort} onChange={setSort} defaultLabel={t('sortDefault')} />
        </div>
      ) : null}
      {/* 목록의 이름을 구역 제목에서 빌려 옵니다. */}
      <ul aria-labelledby="recent-title" className="grid grid-cols-2 border-l border-t border-line xl:grid-cols-4">
        {swords.map((sword) => (
          <li key={sword.id} className="border-b border-r border-line">
            {/* 함께 볼 도검에도 있는 도검은 화면 전환의 출발점으로 쓰지 않습니다. 한 화면에 같은 전환 이름이 둘이면 전환이 통째로 건너뛰어집니다. */}
            <SwordTile sword={localizeForLocale(sword, locale)} heroSource={!relatedIds.has(sword.id)} />
          </li>
        ))}
      </ul>
    </section>
  );
}
