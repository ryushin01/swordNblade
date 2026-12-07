// 'use client': 고른 값을 저장소에 쓰므로 클라이언트 컴포넌트입니다.
'use client';

// 레이블과 셀렉트를 잇는 고유 id를 만듭니다.
import { useId } from 'react';
// 언어와 번역을 읽는 훅입니다.
import { useLocale, useTranslations } from 'next-intl';

// 국가 코드·국가 이름 함수·관세 설정 타입입니다.
import { type CountryCode, countryName, type CustomsConfig, type Locale } from '@snb/domain';

// 장바구니 저장소입니다. 배송 국가가 여기에 들어 있습니다.
import { useCartStore } from '@/entities/cart';
// 클래스 이름을 합치는 도우미입니다.
import { cn } from '@/shared/lib';
// 셀렉트 공통 클래스입니다.
import { selectClassName } from '@/shared/ui';

/**
 * 배송 국가 셀렉트입니다. 고르면 장바구니 전체의 관세 계산 기준이 바뀝니다.
 * 값이 저장소에 있어서, 장바구니에서 고른 국가가 주문서에도 그대로 이어집니다.
 */
export function DestinationSelect({ config, className }: { config: CustomsConfig; className?: string }) {
  // 'Destination' 묶음의 번역을 읽습니다.
  const t = useTranslations('Destination');
  const locale = useLocale() as Locale;
  const id = useId();
  // 지금 고른 국가와, 국가를 바꾸는 함수를 저장소에서 꺼냅니다.
  const destination = useCartStore((state) => state.destination);
  const setDestination = useCartStore((state) => state.setDestination);

  return (
    <div className={cn('grid gap-1.5', className)}>
      {/* 셀렉트의 레이블입니다. htmlFor로 연결합니다. */}
      <label htmlFor={id} className="text-sm">
        {t('label')}
      </label>
      <select
        id={id}
        // value와 onChange를 함께 주면 React가 값을 관리하는 "제어 컴포넌트"가 됩니다.
        value={destination}
        // 고른 값(문자열)을 국가 코드 타입으로 좁혀 저장합니다. 선택지는 모두 관세 표에서 온 값입니다.
        onChange={(event) => setDestination(event.target.value as CountryCode)}
        // 아래 도움말을 셀렉트와 연결합니다.
        aria-describedby={`${id}-hint`}
        className={selectClassName}
      >
        {/* 관세 표에 있는 국가들을 선택지로 그립니다. */}
        {config.countries.map((country) => (
          <option key={country.code} value={country.code}>
            {countryName(country.code, locale)}
          </option>
        ))}
      </select>
      {/* 셀렉트 아래 도움말입니다. */}
      <p id={`${id}-hint`} className="text-sm text-ink-muted">
        {t('hint')}
      </p>
    </div>
  );
}
