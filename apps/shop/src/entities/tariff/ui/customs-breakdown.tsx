// 언어와 번역을 읽는 훅입니다.
import { useLocale, useTranslations } from 'next-intl';

// 국가 이름·금액·퍼센트 형식 함수와 관세 타입들입니다.
import {
  countryName,
  type CustomsConfig,
  type CustomsEstimate,
  findCountryRule,
  formatCurrency,
  formatKRW,
  formatPercent,
  type Locale,
  toCurrency,
} from '@snb/domain';

// 클래스 이름을 합치는 도우미입니다.
import { cn } from '@/shared/lib';

// 국가 코드 타입입니다.
import type { CountryCode } from '@snb/domain';

interface CustomsBreakdownProps {
  // 관세 계산 결과입니다(출고지별 내역과 합계).
  estimate: CustomsEstimate;
  // 계산에 쓴 관세 설정입니다. 세율·환율을 화면에 보여 줄 때 씁니다.
  config: CustomsConfig;
  // 총액 아래에 배송 국가 통화로 환산한 값을 함께 보여 줄지입니다.
  showLocalCurrency?: boolean;
  className?: string;
}

/**
 * 표의 한 줄(항목 이름과 금액)입니다. 이 파일 안에서만 쓰는 작은 컴포넌트입니다.
 */
function Row({ term, value, strong }: { term: string; value: string; strong?: boolean }) {
  return (
    // <dl>(설명 목록) 안에서 <dt>(이름)와 <dd>(값)를 한 쌍으로 묶는 <div>입니다. strong이면 합계 줄처럼 위에 선을 긋고 크게 씁니다.
    <div
      className={cn('flex items-baseline justify-between gap-4 py-1', strong && 'border-t border-line pt-2 text-lg')}
    >
      <dt className={strong ? 'text-ink' : 'text-ink-muted'}>{term}</dt>
      {/* tabular-nums: 숫자 폭을 같게 해 금액의 자릿수가 세로로 맞습니다. */}
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}

/**
 * 출고지별 관세·부가세 예상액과 합계를 보여 줍니다.
 * 계산은 도메인 패키지(estimateCustoms)가 이미 끝냈고, 이 컴포넌트는 결과를 글과 표로 옮기기만 합니다.
 */
export function CustomsBreakdown({ estimate, config, showLocalCurrency = true, className }: CustomsBreakdownProps) {
  // 'Customs' 묶음의 번역을 읽습니다.
  const t = useTranslations('Customs');
  // 지금 화면의 언어입니다.
  const locale = useLocale() as Locale;
  // 배송 국가의 규칙(관세율·부가세율·면세 한도·통화)을 찾습니다.
  const rule = findCountryRule(config, estimate.destination);
  // 합계만 따로 꺼내 둡니다.
  const { totals } = estimate;
  // 원화 금액을 화면 언어에 맞춰 적는 작은 함수입니다.
  const won = (value: number) => formatKRW(value, locale);

  return (
    <div className={cn('grid gap-4', className)}>
      {/* 출고지별 내역입니다. 출고지가 다르면 통관도 따로 하므로 묶음(shipment)마다 한 칸씩 그립니다. */}
      <ul className="grid gap-3">
        {estimate.shipments.map((shipment) => {
          // 이 묶음의 과세 상태를 한 줄로 설명하는 글입니다.
          let status: string;
          // 국내 배송이면 관세가 없습니다.
          if (shipment.domestic) status = t('domestic');
          // 관세·부가세 모두 면제(면세 한도 이하)입니다.
          else if (shipment.dutyExempt && shipment.vatExempt) status = t('exempt');
          // 관세만 면제입니다.
          else if (shipment.dutyExempt) status = t('dutyExempt');
          // 그 밖에는 세율을 함께 적습니다.
          else
            status = t('taxed', {
              duty: formatPercent(rule.dutyRate, locale),
              vat: formatPercent(rule.vatRate, locale),
            });

          return (
            // 출고지는 묶음마다 다르므로 key로 씁니다.
            <li key={shipment.origin} className="rounded-sm border border-line bg-wall-raised/60 p-3">
              {/* 경로(출고지 → 배송지)와 과세 상태입니다. */}
              <p className="flex flex-wrap items-baseline justify-between gap-2">
                <span>
                  {t('route', {
                    from: countryName(shipment.origin, locale),
                    to: countryName(estimate.destination, locale),
                  })}
                </span>
                <span className="text-sm text-ink-muted">{status}</span>
              </p>
              {/* 금액 내역입니다. */}
              <dl className="mt-2 text-sm">
                <Row term={t('goods')} value={won(shipment.goods)} />
                {/* 국내면 '국내 배송비', 해외면 '국제 배송비'로 이름을 바꿉니다. */}
                <Row
                  term={shipment.domestic ? t('domesticShipping') : t('internationalShipping')}
                  value={won(shipment.shipping)}
                />
                {/* 해외 출고일 때만 과세 가격·관세·부가세 줄을 보여 줍니다. */}
                {!shipment.domestic ? (
                  <>
                    <Row
                      // 과세 기준은 나라마다 다릅니다. CIF는 상품값+운임 기준, FOB는 상품값 기준입니다.
                      term={t('dutiable', { basis: rule.valuation === 'CIF' ? t('basisCIF') : t('basisFOB') })}
                      value={won(shipment.dutiableValue)}
                    />
                    <Row term={t('duty')} value={won(shipment.duty)} />
                    {/* 부가세 이름은 한국이면 '부가세', 다른 나라면 그 나라에 맞는 일반 이름을 씁니다. */}
                    <Row term={estimate.destination === 'KR' ? t('vat') : t('vatOther')} value={won(shipment.vat)} />
                  </>
                ) : null}
              </dl>
            </li>
          );
        })}
      </ul>

      {/* 전체 합계입니다. */}
      <dl>
        <Row term={t('totalGoods')} value={won(totals.goods)} />
        <Row term={t('totalShipping')} value={won(totals.shipping)} />
        <Row term={t('totalDuty')} value={won(totals.duty)} />
        <Row term={t('totalVat')} value={won(totals.vat)} />
        {/* 마지막 줄(총액)은 strong으로 강조합니다. 값 없이 쓴 prop은 true입니다. */}
        <Row term={t('total')} value={won(totals.total)} strong />
      </dl>
      {/* 배송 국가의 통화가 원화가 아니면 그 통화로 환산한 금액과 환율을 덧붙입니다. */}
      {showLocalCurrency && rule.currency !== 'KRW' ? (
        <p className="text-right text-sm text-ink-muted">
          {t('approx', {
            amount: formatCurrency(toCurrency(totals.total, rule.currency, config), rule.currency, locale),
            currency: rule.currency,
            rate: won(config.exchangeRates[rule.currency]),
          })}
        </p>
      ) : null}
      {/* 면세 한도 안내와 "예상액"이라는 주의 문구입니다. */}
      <p className="text-sm text-ink-muted">
        {t('limit', { limit: formatCurrency(rule.dutyFreeLimit, rule.limitCurrency, locale) })}
        {/* 출고지에 따라 면세 한도가 다른 나라(예: 미국발 한국행)는 그 한도도 이어서 적습니다. */}
        {rule.originLimits
          ? Object.entries(rule.originLimits)
              .map(([origin, limit]) =>
                t('originLimit', {
                  country: countryName(origin as CountryCode, locale),
                  limit: formatCurrency(limit, rule.limitCurrency, locale),
                }),
              )
              .join('')
          : null}
        {t('estimateNote')}
      </p>
    </div>
  );
}
