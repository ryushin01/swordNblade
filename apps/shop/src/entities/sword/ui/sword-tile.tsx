import { useLocale, useTranslations } from 'next-intl';

import { SwordRelief } from '@snb/sword-art';

import { Link } from '@/shared/i18n';
import { cn } from '@/shared/lib';

import { SwordPrice } from './sword-price';

import type { Locale, Sword } from '@snb/domain';

/** 칸을 그리는 데 필요한 값. 서버가 첫 화면에 이 값만 실어 보내 HTML을 가볍게 합니다. */
export type SwordTileData = Pick<
  Sword,
  'id' | 'slug' | 'name' | 'nameEn' | 'nameOriginal' | 'price' | 'discount' | 'stock' | 'art'
>;

/**
 * 진열대의 한 칸: 베이지 바탕 위 부조(장식), 아래 줄에 대문자 이름과 오른쪽 가격, 마우스를 올리면 보이는 부제.
 * 이름·부제·가격 글자가 링크 이름이 됩니다. sword는 화면 언어로 바꾼 값을 받습니다.
 */
export function SwordTile({
  sword,
  className,
  heroSource = true,
}: {
  sword: SwordTileData;
  className?: string;
  /**
   * 상세 화면의 큰 부조로 날아가는 화면 전환의 출발점으로 쓸지. SSGOI는 같은 키의 첫 요소에서 출발하므로,
   * 한 화면에 같은 도검이 두 번 나올 수 있는 목록(최근 본 도검)은 끕니다.
   */
  heroSource?: boolean;
}) {
  const t = useTranslations('Tile');
  const locale = useLocale() as Locale;
  const soldOut = sword.stock <= 0;
  return (
    <Link href={`/swords/${sword.slug}`} className={cn('group grid content-start gap-3', className)}>
      <span className="relative flex aspect-[4/5] items-center justify-center overflow-hidden bg-wall-sunk px-[8%] py-[10%]">
        <SwordRelief
          art={sword.art}
          // 상세 화면의 큰 부조로 날아가는 화면 전환의 출발점
          transition={heroSource ? { side: 'exit', key: sword.slug } : undefined}
          frame="catalog"
          pigment={0.72}
          className="size-full transition-transform duration-700 ease-out group-hover:scale-[1.04] group-focus-visible:scale-[1.04]"
        />
      </span>
      <span className="grid gap-x-3 gap-y-1 text-[0.8125rem] leading-snug sm:grid-cols-[minmax(0,1fr)_auto]">
        <span className="truncate font-medium uppercase sm:col-start-1 sm:row-start-1">{sword.name}</span>
        <span
          lang={locale === 'ko' ? 'en' : undefined}
          className="truncate text-[0.6875rem] text-ink-muted uppercase transition-opacity sm:col-span-2 sm:row-start-2 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-visible:opacity-100"
        >
          {locale === 'ko' ? sword.nameEn : sword.nameOriginal}
        </span>
        {soldOut ? (
          <span className="sm:col-start-2 sm:row-start-1 sm:text-right">{t('soldOut')}</span>
        ) : (
          <SwordPrice sword={sword} className="sm:col-start-2 sm:row-start-1 sm:justify-end" />
        )}
      </span>
    </Link>
  );
}
