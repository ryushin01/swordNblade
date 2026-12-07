// 번역을 읽는 훅입니다.
import { useTranslations } from 'next-intl';

// 정렬 방식 목록과 타입, 주소 값처럼 믿을 수 없는 글자를 정렬 방식으로 바꾸는 함수입니다.
import { SWORD_SORTS, type SwordSort, toSwordSort } from '@/entities/sword';
// 셀렉트 공통 클래스입니다.
import { selectClassName } from '@/shared/ui';

/**
 * 도검 목록의 정렬 방식을 고르는 셀렉트입니다. 찜 목록과 최근 본 도검이 함께 씁니다.
 * 검의 회랑의 찾기 폼과 같은 선택지(가격·길이)를 쓰되, 첫 선택지(정렬하지 않은 원래 순서)의 이름만 목록마다 다릅니다.
 * 고른 값은 부모가 state로 들고(제어 컴포넌트), 실제 정렬은 부모가 `filterSwords`로 합니다.
 */
export function SwordSortSelect({
  id,
  value,
  onChange,
  defaultLabel,
}: {
  // 레이블과 셀렉트를 잇는 id입니다. 한 화면에 이 컴포넌트가 둘 있어도 겹치지 않게 부모가 정합니다.
  id: string;
  value: SwordSort;
  onChange: (sort: SwordSort) => void;
  // 원래 순서의 이름입니다(찜 목록: '찜한 순', 최근 본 도검: '최근 본 순').
  defaultLabel: string;
}) {
  // 정렬 이름은 검의 회랑(Home)의 번역을 함께 씁니다.
  const t = useTranslations('Home');
  return (
    <div className="flex items-center gap-2">
      {/* 보이는 레이블을 htmlFor로 셀렉트와 잇습니다. 화면 낭독기가 "정렬, 콤보 상자"로 읽습니다. */}
      <label htmlFor={id} className="text-[0.8125rem]">
        {t('sortLabel')}
      </label>
      <select
        id={id}
        value={value}
        // 셀렉트의 값은 글자라, 목록에 있는 정렬 방식인지 확인한 뒤 부모에 알립니다.
        onChange={(event) => onChange(toSwordSort(event.target.value))}
        className={selectClassName}
      >
        {SWORD_SORTS.map((sort) => (
          <option key={sort} value={sort}>
            {sort === 'recommended' ? defaultLabel : t(`sort.${sort}`)}
          </option>
        ))}
      </select>
    </div>
  );
}
