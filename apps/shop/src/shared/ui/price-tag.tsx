// 언어와 번역을 읽는 훅입니다.
import { useLocale, useTranslations } from 'next-intl';

// 금액 형식 함수와 언어 타입입니다.
import { formatKRW, type Locale } from '@snb/domain';

// 클래스 이름을 합치는 도우미입니다.
import { cn } from '@/shared/lib/utils';

interface PriceTagProps {
  // 지금 내는 값입니다.
  price: number;
  // 할인 전 값입니다. 없거나 price보다 크지 않으면 할인이 없는 것으로 봅니다.
  listPrice?: number;
  // 할인율(%)입니다. 주면 'n% 할인'을 함께 보여 줍니다.
  rate?: number;
  // lg: 상세 화면처럼 판매가를 크게, 정가와 할인율은 작게 그립니다. inherit: 부모 글자 크기를 따릅니다.
  size?: 'inherit' | 'lg';
  className?: string;
}

/**
 * 금액입니다. 할인 중이면 정가에 줄을 긋고 할인가와 할인율을 함께 보여 줍니다.
 * 줄 긋기(del)는 화면 낭독기가 읽지 않는 경우가 많아 '정가'·'할인가'를 숨긴 글자(sr-only)로 붙이고,
 * 색만으로 알리지 않도록 할인율도 글자로 씁니다.
 * 낱말 사이 공백({' '})은 flex 안에서 화면에 보이지 않지만, 접근 이름이 '정가 68,000원 할인가 …'로 띄어 읽히게 합니다.
 */
export function PriceTag({ price, listPrice, rate, size = 'inherit', className }: PriceTagProps) {
  // 'Price' 묶음의 번역을 읽습니다.
  const t = useTranslations('Price');
  // 지금 화면의 언어입니다.
  const locale = useLocale() as Locale;
  // 큰 크기인지 미리 계산해 둡니다.
  const lg = size === 'lg';
  // 할인이 없으면 금액만 그리고 끝냅니다. 이렇게 먼저 끝내는 것을 "이른 반환"이라 하며, 아래 코드를 단순하게 만듭니다.
  if (listPrice === undefined || listPrice <= price) {
    // tabular-nums: 숫자 폭을 같게 해 금액이 바뀌어도 글자가 흔들리지 않게 합니다.
    return <span className={cn('tabular-nums', lg && 'text-3xl', className)}>{formatKRW(price, locale)}</span>;
  }
  // 정가·할인율에 쓰는 작은 글자 크기입니다. 0.8em은 부모 글자의 80%입니다.
  const minor = lg ? 'text-base' : 'text-[0.8em]';
  return (
    <span className={cn('inline-flex flex-wrap items-baseline gap-x-1.5 tabular-nums', lg && 'gap-x-2', className)}>
      {/* <del>은 "지워진 내용"을 뜻하는 요소로, 브라우저가 줄을 그어 줍니다. */}
      <del className={cn(minor, 'text-ink-muted')}>
        {/* 화면에는 안 보이고 화면 낭독기만 읽는 '정가' 글자입니다. */}
        <span className="sr-only">{t('list')}</span> {formatKRW(listPrice, locale)}
      </del>{' '}
      {/* 판매가입니다. 안쪽의 숨긴 글자 '할인가'는 화면 낭독기만 읽습니다. */}
      <span className={cn(lg && 'text-3xl')}>
        <span className="sr-only">{t('sale')}</span> {formatKRW(price, locale)}
      </span>
      {/* 할인율이 있을 때만(0·undefined가 아닐 때) 붙입니다. */}
      {rate ? (
        // <>…</>는 Fragment입니다. 불필요한 요소를 더하지 않고 여러 개를 묶습니다.
        <>
          {' '}
          <span className={cn(minor, 'text-accent')}>{t('off', { rate })}</span>
        </>
      ) : null}
    </span>
  );
}
