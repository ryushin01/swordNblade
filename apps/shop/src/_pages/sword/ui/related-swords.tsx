// 'use client': Mock API에서 같은 분류의 도검을 받아 그리므로 클라이언트 컴포넌트입니다.
'use client';

// 언어와 번역을 읽는 훅입니다.
import { useLocale, useTranslations } from 'next-intl';

// 번역 함수·함께 볼 도검 고르기·진열대 칸·도검 목록 훅입니다.
import { localizeForLocale, relatedSwords, SwordTile, useSwords } from '@/entities/sword';

// 타입만 가져옵니다.
import type { Locale, Sword } from '@snb/domain';

/**
 * 상세 아래의 '함께 볼 도검'입니다. 불러오기 전이나 실패했을 때는 아무것도 보여 주지 않습니다(부가 정보라 오류로 화면을 어지럽히지 않음).
 */
export function RelatedSwords({ sword }: { sword: Sword }) {
  // 번역과 화면 언어입니다.
  const t = useTranslations('Related');
  const locale = useLocale() as Locale;
  // 같은 분류의 도검만 받습니다.
  const { data } = useSwords(sword.category);
  // 받았으면 같은 형태를 앞세워 최대 4점을 고릅니다.
  const swords = data ? relatedSwords(sword, data) : [];
  // 없으면 구역 자체를 그리지 않습니다.
  if (swords.length === 0) return null;
  return (
    <section aria-labelledby="related-title" className="mx-auto max-w-[90rem] py-12">
      <h2 id="related-title" className="text-carved pb-6 text-center text-2xl">
        {t('title')}
      </h2>
      {/* 목록의 이름을 구역 제목에서 빌려 옵니다. */}
      <ul aria-labelledby="related-title" className="grid grid-cols-2 border-l border-t border-line xl:grid-cols-4">
        {swords.map((item) => (
          <li key={item.id} className="border-b border-r border-line">
            <SwordTile sword={localizeForLocale(item, locale)} />
          </li>
        ))}
      </ul>
    </section>
  );
}
