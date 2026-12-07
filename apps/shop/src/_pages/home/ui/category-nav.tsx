// 언어와 번역을 읽는 훅입니다.
import { useLocale, useTranslations } from 'next-intl';

// 분류 이름 함수와 분류 목록입니다.
import { categoryLabel, type Locale, SWORD_CATEGORIES, type SwordCategory } from '@snb/domain';

// 언어 경로를 붙여 주는 Link입니다.
import { Link } from '@/shared/i18n';
// 클래스 이름을 합치는 도우미입니다.
import { cn } from '@/shared/lib';

/**
 * 분류 링크(전체와 각 분류)입니다. 지금 보고 있는 분류는 aria-current로 알립니다.
 * 버튼이 아니라 링크라서 자바스크립트 없이도 동작하고, 고른 분류가 주소(?category=)에 남습니다.
 */
export function CategoryNav({ current }: { current?: SwordCategory }) {
  // 번역과 화면 언어입니다.
  const t = useTranslations('Home');
  const locale = useLocale() as Locale;
  // 맨 앞의 undefined는 '전체'를 뜻합니다.
  const items: Array<SwordCategory | undefined> = [undefined, ...SWORD_CATEGORIES];
  return (
    // 내비게이션에 이름을 붙여 다른 <nav>와 구분합니다.
    <nav aria-label={t('categoryNav')} className="mx-auto max-w-[90rem] px-4 pb-4 sm:px-9">
      <ul className="-ml-2 flex flex-wrap items-center gap-x-1 gap-y-1 sm:-ml-3">
        {items.map((value) => {
          // 지금 보고 있는 분류인지입니다.
          const active = value === current;
          return (
            // 전체는 값이 없으므로 key를 'all'로 둡니다.
            <li key={value ?? 'all'}>
              <Link
                // 분류가 있으면 ?category=값을 붙이고, 전체면 조건 없는 첫 화면으로 갑니다.
                href={value ? { pathname: '/', query: { category: value } } : '/'}
                // aria-current="page": 지금 화면에 해당하는 링크임을 화면 낭독기에 알립니다. 밑줄로도 구분합니다.
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'inline-flex min-h-11 items-center px-2 text-[0.8125rem] uppercase text-ink-muted transition-colors hover:text-ink sm:px-3',
                  active && 'text-ink underline decoration-1 underline-offset-8',
                )}
              >
                {value ? categoryLabel(value, locale) : t('all')}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
