import Form from 'next/form';
import { useLocale, useTranslations } from 'next-intl';

import { kindLabel, type Locale, SWORD_KINDS, type SwordKind } from '@snb/domain';

import { SWORD_SORTS, type SwordSort } from '@/entities/sword';
import { getPathname } from '@/shared/i18n';
import { selectClassName } from '@/shared/ui';

import type { SwordCategory } from '@snb/domain';

/**
 * 도검 찾기·형태 거르기·할인 거르기·정렬. GET 폼이라 자바스크립트 없이도 동작하고, 결과는 주소(?q=&sort=)에 남습니다.
 * 형태·정렬을 바꿔도 바로 이동하지 않고 [찾기]를 눌러야 적용합니다(사용자 요구에 따른 실행).
 */
interface SearchFormProps {
  category?: SwordCategory;
  q: string;
  sort: SwordSort;
  kind?: SwordKind;
  sale: boolean;
}

export function SearchForm({ category, q, sort, kind, sale }: SearchFormProps) {
  const t = useTranslations('Home');
  const locale = useLocale();
  return (
    <Form
      action={getPathname({ href: '/', locale })}
      role="search"
      aria-label={t('searchLabel')}
      id="search"
      className="mx-auto flex max-w-[90rem] scroll-mt-28 flex-wrap items-end gap-3 px-4 pb-8 sm:px-9"
    >
      {category ? <input type="hidden" name="category" value={category} /> : null}
      <div className="grid min-w-0 flex-1 basis-56 gap-1.5">
        <label htmlFor="sword-q" className="text-[0.8125rem]">
          {t('queryLabel')}
        </label>
        <input
          id="sword-q"
          type="search"
          name="q"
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
        <select id="sword-sort" name="sort" defaultValue={sort} className={selectClassName}>
          {SWORD_SORTS.map((value) => (
            <option key={value} value={value}>
              {t(`sort.${value}`)}
            </option>
          ))}
        </select>
      </div>
      <div className="flex min-h-11 items-center gap-2">
        <input
          id="sword-sale"
          type="checkbox"
          name="sale"
          value="1"
          defaultChecked={sale}
          className="size-5 shrink-0 accent-ink"
        />
        <label htmlFor="sword-sale" className="text-[0.8125rem]">
          {t('saleOnly')}
        </label>
      </div>
      <button
        type="submit"
        className="h-11 bg-ink px-8 text-[0.8125rem] text-primary-foreground uppercase hover:bg-ink/85"
      >
        {t('submit')}
      </button>
    </Form>
  );
}
