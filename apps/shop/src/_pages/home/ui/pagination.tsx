// 번역을 읽는 훅입니다.
import { useTranslations } from 'next-intl';
// 이전·다음 화살표 아이콘입니다.
import { ChevronLeft, ChevronRight } from 'lucide-react';

// 언어 경로를 붙여 주는 Link입니다.
import { Link } from '@/shared/i18n';
// 클래스 이름을 합치는 도우미입니다.
import { cn } from '@/shared/lib';

// 주소에 그대로 이어 줄 조건(분류·검색어 등)입니다.
type Query = Record<string, string>;

// 쪽 번호 칸의 공통 모양입니다. size-11(44px)로 누르기 좋게 합니다.
const ITEM = 'inline-flex size-11 items-center justify-center rounded-sm text-sm tabular-nums';

/**
 * 목록 쪽 이동입니다. 링크라 자바스크립트 없이도 동작하고 쪽 번호가 주소(?page=)에 남습니다.
 * 지금 쪽은 aria-current="page", 첫·마지막 쪽에서는 이전·다음을 링크 대신 비활성 글자로 둡니다.
 */
export function Pagination({ page, pages, query }: { page: number; pages: number; query: Query }) {
  // 'Home' 묶음의 번역입니다.
  const t = useTranslations('Home');
  // 한 쪽뿐이면 그리지 않습니다.
  if (pages <= 1) return null;
  // 쪽 번호로 주소를 만듭니다. 1쪽은 page를 붙이지 않아 주소를 깔끔하게 둡니다.
  const href = (target: number) => ({
    pathname: '/' as const,
    query: target > 1 ? { ...query, page: String(target) } : query,
  });

  return (
    // 내비게이션에 이름을 붙입니다.
    <nav aria-label={t('pagination')} className="mx-auto max-w-[90rem] px-4 py-8 sm:px-8">
      <ul className="flex flex-wrap items-center justify-center gap-1">
        <li>
          {/* 이전 쪽이 있으면 링크를, 없으면(첫 쪽) 흐린 화살표만 보여 줍니다. 갈 곳 없는 링크를 두지 않습니다. */}
          {page > 1 ? (
            <Link href={href(page - 1)} aria-label={t('prevPage')} className={cn(ITEM, 'hover:bg-wall-raised')}>
              <ChevronLeft aria-hidden="true" className="size-5" strokeWidth={1.5} />
            </Link>
          ) : (
            <span aria-hidden="true" className={cn(ITEM, 'text-ink-muted/40')}>
              <ChevronLeft className="size-5" strokeWidth={1.5} />
            </span>
          )}
        </li>
        {/* 1부터 마지막 쪽까지 번호를 그립니다. */}
        {Array.from({ length: pages }, (_, index) => index + 1).map((target) => (
          <li key={target}>
            <Link
              href={href(target)}
              // 지금 쪽에 "현재" 표시를 하고 테두리로도 구분합니다.
              aria-current={target === page ? 'page' : undefined}
              className={cn(
                ITEM,
                target === page ? 'border-2 border-ink' : 'border border-transparent hover:bg-wall-raised',
              )}
            >
              {/* 이름은 '1쪽'(영어 'Page 1')으로 읽히고, 보이는 숫자가 이름 안에 그대로 들어갑니다. 앞뒤 글자는 언어에 따라 있거나 없습니다. */}
              {t('pagePrefix') ? <span className="sr-only">{t('pagePrefix')}</span> : null}
              {target}
              {t('pageSuffix') ? <span className="sr-only">{t('pageSuffix')}</span> : null}
            </Link>
          </li>
        ))}
        <li>
          {/* 다음 쪽도 같은 방식입니다. */}
          {page < pages ? (
            <Link href={href(page + 1)} aria-label={t('nextPage')} className={cn(ITEM, 'hover:bg-wall-raised')}>
              <ChevronRight aria-hidden="true" className="size-5" strokeWidth={1.5} />
            </Link>
          ) : (
            <span aria-hidden="true" className={cn(ITEM, 'text-ink-muted/40')}>
              <ChevronRight className="size-5" strokeWidth={1.5} />
            </span>
          )}
        </li>
      </ul>
    </nav>
  );
}
