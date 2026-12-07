// 국가 코드·국가 규칙·관세 설정의 타입입니다.
import type { CountryCode, CountryRule, CustomsConfig } from './types';

// 관세 계산에 넣는 상품 한 줄입니다.
export interface CustomsLineInput {
  // 출고지(이 상품이 출발하는 나라)입니다.
  origin: CountryCode;
  // 원화 단가입니다.
  unitPrice: number;
  quantity: number;
}

// 출고지 하나(배송 1건)의 계산 결과입니다.
export interface ShipmentEstimate {
  origin: CountryCode;
  // 출고지와 배송지가 같은지(국내 배송)입니다.
  domestic: boolean;
  // 상품 금액 합계와 배송비입니다.
  goods: number;
  shipping: number;
  // 물품가격을 면세 한도 통화로 바꾼 값입니다. 면세 여부를 가릴 때 씁니다.
  goodsInLimitCurrency: number;
  // 이 출발지에 적용된 관세 면세 한도(한도 통화 기준)입니다.
  appliedDutyFreeLimit: number;
  // 관세·부가세가 면제되는지입니다.
  dutyExempt: boolean;
  vatExempt: boolean;
  // 과세가격(원)입니다. 세금을 매기는 기준 금액입니다.
  dutiableValue: number;
  // 관세와 부가세입니다.
  duty: number;
  vat: number;
}

// 전체 계산 결과입니다: 배송지, 출고지별 내역, 합계.
export interface CustomsEstimate {
  destination: CountryCode;
  shipments: ShipmentEstimate[];
  totals: { goods: number; shipping: number; duty: number; vat: number; total: number };
}

/**
 * 원 단위 아래를 버리고 10원 단위로 맞춥니다(관세·부가세 10원 미만 절사).
 */
export const floorTo10 = (value: number): number => Math.floor(value / 10) * 10;

/**
 * 배송 국가의 관세 규칙을 찾습니다. 표에 없는 국가면 오류를 던집니다.
 */
export function findCountryRule(config: CustomsConfig, code: CountryCode): CountryRule {
  const rule = config.countries.find((country) => country.code === code);
  if (!rule) throw new Error(`관세 규칙이 없는 국가입니다: ${code}`);
  return rule;
}

/**
 * 관세 표에 있는 배송 국가를 돌려줍니다. 표에 없는 값(깨진 저장값, 없어진 국가)이면 대한민국, 표에 대한민국도
 * 없으면 첫 국가로 계산해, 관세를 계산하는 화면이 예외로 멈추지 않게 합니다.
 */
export function resolveDestination(config: CustomsConfig, code: string | null | undefined): CountryCode {
  // 표에 있는 국가 코드들입니다.
  const codes = config.countries.map((country) => country.code);
  // 받은 값이 표에 있으면 그대로 씁니다.
  if (code && (codes as string[]).includes(code)) return code as CountryCode;
  return codes.includes('KR') ? 'KR' : (codes[0] ?? 'KR');
}

/**
 * 원화를 다른 통화로 바꿉니다. 환율은 "그 통화 1단위당 원"입니다.
 */
export function toCurrency(krw: number, currency: keyof CustomsConfig['exchangeRates'], config: CustomsConfig): number {
  const rate = config.exchangeRates[currency];
  // 환율이 없거나 0 이하이면 계산할 수 없으므로 오류로 알립니다.
  if (!rate || rate <= 0) throw new Error(`환율이 올바르지 않습니다: ${currency}`);
  return krw / rate;
}

/**
 * 출고지(origin)별로 묶어 배송 1건씩 관세·부가세를 계산합니다.
 * - 출고지와 배송지가 같으면 국내 배송으로 보고 세금을 매기지 않습니다.
 * - 면세 판단은 물품가격만 보고, 과세가격은 국가 규칙(CIF/FOB)을 따릅니다.
 * - 부가세 과세표준은 과세가격 + 관세입니다.
 * 입력만으로 결과가 정해지는 순수 함수라 쇼핑몰 화면과 Mock 서버가 같은 금액을 계산합니다.
 */
export function estimateCustoms(
  lines: CustomsLineInput[],
  destination: CountryCode,
  config: CustomsConfig,
): CustomsEstimate {
  // 배송 국가의 규칙입니다.
  const rule = findCountryRule(config, destination);
  // 출고지별 상품 금액 합계를 모을 Map입니다.
  const byOrigin = new Map<CountryCode, number>();

  // 줄마다 출고지별로 금액(단가 × 수량)을 더합니다. 수량이 0 이하인 줄은 건너뜁니다.
  for (const line of lines) {
    if (line.quantity <= 0) continue;
    byOrigin.set(line.origin, (byOrigin.get(line.origin) ?? 0) + line.unitPrice * line.quantity);
  }

  // 출고지마다 배송 1건으로 계산합니다.
  const shipments: ShipmentEstimate[] = [...byOrigin.entries()].map(([origin, goods]) => {
    // 출고지와 배송지가 같으면 국내 배송입니다.
    const domestic = origin === destination;
    // 국내·국제에 따라 배송비가 다릅니다.
    const shipping = domestic ? config.shipping.domestic : config.shipping.international;
    // 상품 금액을 면세 한도의 통화로 바꿉니다.
    const goodsInLimitCurrency = toCurrency(goods, rule.limitCurrency, config);
    // 출고지에 따라 한도가 다른 경우(예: 미국발 한국행 200달러)가 있으면 그 한도를 씁니다.
    const originLimit = rule.originLimits?.[origin];
    const dutyLimit = originLimit ?? rule.dutyFreeLimit;
    const vatLimit = originLimit ?? rule.vatFreeLimit;

    // 국내 배송은 세금이 없습니다.
    if (domestic) {
      return {
        origin,
        domestic,
        goods,
        shipping,
        goodsInLimitCurrency,
        appliedDutyFreeLimit: dutyLimit,
        dutyExempt: true,
        vatExempt: true,
        dutiableValue: 0,
        duty: 0,
        vat: 0,
      };
    }

    // 물품가격이 한도 이하이면 면제입니다.
    const dutyExempt = goodsInLimitCurrency <= dutyLimit;
    const vatExempt = goodsInLimitCurrency <= vatLimit;
    // 과세가격: CIF는 상품값 + 배송비, FOB는 상품값만입니다.
    const dutiableValue = rule.valuation === 'CIF' ? goods + shipping : goods;
    // 관세 = 과세가격 × 관세율(10원 미만 버림). 면제면 0입니다.
    const duty = dutyExempt ? 0 : floorTo10(dutiableValue * rule.dutyRate);
    // 부가세 = (과세가격 + 관세) × 부가세율입니다.
    const vat = vatExempt ? 0 : floorTo10((dutiableValue + duty) * rule.vatRate);

    return {
      origin,
      domestic,
      goods,
      shipping,
      goodsInLimitCurrency,
      appliedDutyFreeLimit: dutyLimit,
      dutyExempt,
      vatExempt,
      dutiableValue,
      duty,
      vat,
    };
  });

  // 모든 배송의 금액을 더합니다. reduce는 배열을 하나의 값으로 줄입니다.
  const totals = shipments.reduce(
    (sum, shipment) => ({
      goods: sum.goods + shipment.goods,
      shipping: sum.shipping + shipment.shipping,
      duty: sum.duty + shipment.duty,
      vat: sum.vat + shipment.vat,
      total: 0,
    }),
    { goods: 0, shipping: 0, duty: 0, vat: 0, total: 0 },
  );
  // 총액은 네 값을 더한 것입니다.
  totals.total = totals.goods + totals.shipping + totals.duty + totals.vat;

  return { destination, shipments, totals };
}

/**
 * 칼날 15cm(150mm) 이상인 진검은 한국에서 소지허가 대상입니다.
 */
export const PERMIT_BLADE_LENGTH_MM = 150;

/**
 * 소지 허가가 필요한 도검인지 판정합니다: 날이 서 있고 칼날이 기준 길이 이상일 때입니다.
 */
export function requiresPossessionPermit(specs: { bladeLength: number; edge: 'sharp' | 'blunt' }): boolean {
  return specs.edge === 'sharp' && specs.bladeLength >= PERMIT_BLADE_LENGTH_MM;
}
