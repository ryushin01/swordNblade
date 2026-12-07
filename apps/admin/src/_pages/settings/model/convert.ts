// 국가별 규칙과 관세 설정의 타입입니다.
import type { CountryRule, CustomsConfig } from '@snb/domain';

/**
 * 폼에서 다루는 국가 규칙입니다. 화면에서는 세율을 %(예: 8)로 다루고, 저장할 때 0~1(예: 0.08)로 바꿉니다.
 */
export type RuleForm = Omit<CountryRule, 'dutyRate' | 'vatRate'> & { dutyRate: number; vatRate: number };
// 폼 전체의 모양입니다.
export type SettingsForm = Omit<CustomsConfig, 'countries'> & { countries: RuleForm[] };

/**
 * 저장된 설정을 폼 값으로 바꿉니다(세율 × 100).
 */
export const toForm = (config: CustomsConfig): SettingsForm => ({
  ...config,
  countries: config.countries.map((rule) => ({ ...rule, dutyRate: rule.dutyRate * 100, vatRate: rule.vatRate * 100 })),
});

/**
 * 폼 값을 저장할 설정으로 바꿉니다(세율 ÷ 100). 폼에 없는 값은 원래 설정(base)을 그대로 둡니다.
 */
export const fromForm = (values: SettingsForm, base: CustomsConfig): CustomsConfig => ({
  ...base,
  // 원화는 늘 1입니다.
  exchangeRates: { ...base.exchangeRates, ...values.exchangeRates, KRW: 1 },
  shipping: values.shipping,
  // 국가 목록은 원래 설정의 순서를 따르고, 폼에서 고친 네 값만 덮어씁니다.
  countries: base.countries.map((rule, index) => {
    const edited = values.countries[index]!;
    return {
      ...rule,
      // 입력값이 글자로 올 수도 있어 숫자로 바꿉니다.
      dutyRate: Number(edited.dutyRate) / 100,
      vatRate: Number(edited.vatRate) / 100,
      dutyFreeLimit: Number(edited.dutyFreeLimit),
      vatFreeLimit: Number(edited.vatFreeLimit),
    };
  }),
});
