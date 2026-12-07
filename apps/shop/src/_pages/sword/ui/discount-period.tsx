// 'use client': 분마다 바뀌는 '지금'(useNow)을 쓰므로 클라이언트 컴포넌트입니다.
'use client';

// 언어와 번역을 읽는 훅입니다.
import { useLocale, useTranslations } from 'next-intl';

// 할인 상태(예정·진행·종료)를 판정하는 함수와 도검 타입입니다.
import { discountStatus, type Sword } from '@snb/domain';

// 분 단위의 '지금'입니다.
import { useNow } from '@/shared/lib/use-now';

/**
 * 할인 기간 안내입니다. 할인 중이면 끝나는 날, 시작 전이면 시작하는 날을 알립니다. 끝났거나 기한이 없으면 그리지 않습니다.
 * 상세 화면에서만 쓰므로 이 페이지 슬라이스에 둡니다(공개 API로 내보내면 그 슬라이스를 쓰는 모든 화면 묶음에 들어감).
 */
export function DiscountPeriod({ sword, className }: { sword: Pick<Sword, 'discount'>; className?: string }) {
  // 번역·언어·지금 시각입니다.
  const t = useTranslations('Price');
  const locale = useLocale();
  const now = useNow();
  // 도검의 할인 정보를 꺼냅니다.
  const { discount } = sword;
  // 할인이 없으면 그리지 않습니다.
  if (!discount) return null;
  // 날짜(YYYY-MM-DD)를 화면 언어의 긴 날짜로 바꿉니다. 할인 날짜는 한국 시간(KST) 기준 날짜입니다.
  const day = (date: string) =>
    new Intl.DateTimeFormat(locale === 'ko' ? 'ko-KR' : 'en-US', { dateStyle: 'long', timeZone: 'Asia/Seoul' }).format(
      // 날짜 뒤에 한국 시간 자정을 붙여 해석해, 보는 사람의 시간대와 상관없이 같은 날짜가 나오게 합니다.
      new Date(`${date}T00:00:00+09:00`),
    );
  // 지금 시각 기준의 할인 상태입니다.
  const status = discountStatus(discount, now);
  // 시작 전이고 시작일이 있으면 "○월 ○일부터 n% 할인"을 알립니다.
  if (status === 'scheduled' && discount.startsAt) {
    return <p className={className}>{t('upcoming', { date: day(discount.startsAt), rate: discount.rate })}</p>;
  }
  // 할인 중이고 종료일이 있으면 "○월 ○일까지"를 알립니다.
  if (status === 'active' && discount.endsAt) {
    return <p className={className}>{t('until', { date: day(discount.endsAt) })}</p>;
  }
  // 그 밖(끝났거나 기한이 없음)에는 그리지 않습니다.
  return null;
}
