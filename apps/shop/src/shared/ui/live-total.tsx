// 지금 화면의 언어를 읽는 훅입니다.
import { useLocale } from 'next-intl';

// formatKRW: 숫자를 '68,000원' 또는 '₩68,000'으로 바꿉니다.
import { formatKRW, type Locale } from '@snb/domain';

/**
 * 금액이 바뀌면 화면 낭독기에 합계만 짧게 알려 줍니다. 눈에는 보이지 않는 영역입니다(sr-only).
 * 수량을 바꾸면 눈으로는 합계가 바뀐 것이 보이지만, 화면 낭독기 사용자는 알 수 없기 때문에 둡니다.
 */
export function LiveTotal({ total, label }: { total: number; label: string }) {
  // useLocale은 string을 주므로 우리 언어 타입으로 좁힙니다.
  const locale = useLocale() as Locale;
  return (
    // role="status"는 "급하지 않은 알림"입니다(polite·atomic을 함께 뜻함). 영역은 처음부터 두고 글자만 바꿔야 읽힙니다.
    <p className="sr-only" role="status">
      {label} {formatKRW(total, locale)}
    </p>
  );
}
