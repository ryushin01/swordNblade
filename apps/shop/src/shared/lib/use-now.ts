// 'use client': 훅을 쓰는 파일입니다.
'use client';

// next-intl이 주는 '요청 시각'입니다. 서버가 HTML을 그릴 때의 시각을 브라우저도 같은 값으로 받습니다.
import { useNow as useIntlNow } from 'next-intl';

// 분 단위의 '지금'을 주는 공용 훅입니다(어드민과 함께 씀).
import { useMinuteNow } from '@snb/react-kit';

/**
 * 할인 기간을 가르는 '지금'(분 단위, 밀리초)입니다.
 * 서버가 그린 HTML과 hydrate 첫 렌더에서는 요청 시각을 써 둘이 어긋나지 않게 하고, 그 뒤에는 브라우저 시계를 씁니다.
 * 분이 바뀌면 다시 그려, 자정에 시작·종료하는 할인이 새로고침 없이 바뀝니다.
 */
export function useNow(): number {
  return useMinuteNow(useIntlNow().getTime());
}
