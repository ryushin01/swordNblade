// GET 폼을 클라이언트 이동으로 처리해 주는 Next.js의 <form>입니다. 자바스크립트가 없으면 보통 폼처럼 동작합니다.
import Form from 'next/form';
// 언어와 번역을 읽는 훅입니다.
import { useLocale, useTranslations } from 'next-intl';

// 형태 이름 함수와 형태 목록입니다.
import { kindLabel, type Locale, SWORD_KINDS, type SwordKind } from '@snb/domain';

// 정렬 방식 목록입니다.
import { SWORD_SORTS, type SwordSort } from '@/entities/sword';
// 언어별 주소를 만드는 함수입니다.
import { getPathname } from '@/shared/i18n';
// 셀렉트 공통 클래스입니다.
import { selectClassName } from '@/shared/ui';

// 타입만 가져옵니다.
import type { SwordCategory } from '@snb/domain';

/**
 * 찾기 폼이 받는 지금 조건입니다. 폼의 처음 값으로 씁니다.
 */
interface SearchFormProps {
  category?: SwordCategory;
  q: string;
  sort: SwordSort;
  kind?: SwordKind;
  sale: boolean;
}

/**
 * 도검 찾기·형태 거르기·할인 거르기·정렬입니다. GET 폼이라 자바스크립트 없이도 동작하고, 결과는 주소(?q=&sort=)에 남습니다.
 * 형태·정렬을 바꿔도 바로 이동하지 않고 [찾기]를 눌러야 적용합니다(KWCAG: 사용자 요구에 따른 실행. 값만 바꿨는데 화면이 바뀌면 혼란스럽습니다).
 */
export function SearchForm({ category, q, sort, kind, sale }: SearchFormProps) {
  // 번역과 화면 언어입니다.
  const t = useTranslations('Home');
  const locale = useLocale();
  return (
    <Form
      // 제출하면 이 주소 뒤에 ?q=…&kind=… 가 붙어 이동합니다.
      action={getPathname({ href: '/', locale })}
      // role="search": 화면 낭독기가 "검색" 영역으로 알려 줍니다.
      role="search"
      aria-label={t('searchLabel')}
      // 머리글의 돋보기 링크(/#search)가 이리로 옵니다.
      id="search"
      className="mx-auto flex max-w-[90rem] scroll-mt-28 flex-wrap items-end gap-3 px-4 pb-8 sm:px-9"
    >
      {/* 고른 분류는 숨은 입력으로 함께 보내, 찾아도 분류가 유지되게 합니다. */}
      {category ? <input type="hidden" name="category" value={category} /> : null}
      <div className="grid min-w-0 flex-1 basis-56 gap-1.5">
        {/* 입력칸마다 보이는 레이블을 둡니다(placeholder만으로 대신하지 않음). */}
        <label htmlFor="sword-q" className="text-[0.8125rem]">
          {t('queryLabel')}
        </label>
        <input
          id="sword-q"
          // type="search": 모바일 자판에 '검색' 키가 나오고, 지우기(x) 버튼이 생깁니다.
          type="search"
          name="q"
          // defaultValue: 처음 값만 주고 이후는 브라우저가 관리합니다(비제어 입력). 제출할 때만 값이 필요해 state가 없습니다.
          defaultValue={q}
          placeholder={t('queryPlaceholder')}
          autoComplete="off"
          className="h-11 border border-input bg-wall px-3 text-base placeholder:text-ink-muted"
        />
      </div>
      <div className="grid gap-1.5">
        <label htmlFor="sword-kind" className="text-[0.8125rem]">
          {t('kindLabel')}
        </label>
        {/* 형태 셀렉트입니다. 첫 선택지는 '전체'입니다. */}
        <select id="sword-kind" name="kind" defaultValue={kind ?? ''} className={selectClassName}>
          <option value="">{t('kindAll')}</option>
          {SWORD_KINDS.map((value) => (
            <option key={value} value={value}>
              {kindLabel(value, locale as Locale)}
            </option>
          ))}
        </select>
      </div>
      <div className="grid gap-1.5">
        <label htmlFor="sword-sort" className="text-[0.8125rem]">
          {t('sortLabel')}
        </label>
        {/* 정렬 셀렉트입니다. */}
        <select id="sword-sort" name="sort" defaultValue={sort} className={selectClassName}>
          {SWORD_SORTS.map((value) => (
            <option key={value} value={value}>
              {t(`sort.${value}`)}
            </option>
          ))}
        </select>
      </div>
      <div className="flex min-h-11 items-center gap-2">
        {/* 할인만 보기 확인란입니다. 체크하면 sale=1이 보내집니다. */}
        <input
          id="sword-sale"
          type="checkbox"
          name="sale"
          value="1"
          defaultChecked={sale}
          className="size-5 shrink-0 accent-ink"
        />
        {/* 확인란 옆 글자를 레이블로 연결해 글자를 눌러도 체크됩니다. */}
        <label htmlFor="sword-sale" className="text-[0.8125rem]">
          {t('saleOnly')}
        </label>
      </div>
      <button
        // 누르면 폼이 제출됩니다.
        type="submit"
        className="h-11 bg-ink px-8 text-[0.8125rem] text-primary-foreground uppercase hover:bg-ink/85"
      >
        {t('submit')}
      </button>
    </Form>
  );
}
