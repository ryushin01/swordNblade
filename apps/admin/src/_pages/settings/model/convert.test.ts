// 폼 값 ↔ 저장 값 변환 테스트입니다.
import { DEFAULT_CUSTOMS_CONFIG } from '@snb/domain';

import { fromForm, toForm } from './convert';

describe('관세 설정 폼 변환', () => {
  // 0.08 같은 세율이 폼에서는 8(%)로 보이고, 저장할 때 다시 0.08이 되는지 봅니다.
  it('세율을 %로 보여 주고 저장할 때 0~1로 되돌린다', () => {
    const form = toForm(DEFAULT_CUSTOMS_CONFIG);
    expect(form.countries[0]?.dutyRate).toBeCloseTo(8);

    form.countries[0]!.dutyRate = 6.5;
    const saved = fromForm(form, DEFAULT_CUSTOMS_CONFIG);
    expect(saved.countries[0]?.dutyRate).toBeCloseTo(0.065);
    expect(saved.countries[0]?.permitNote).toBe(DEFAULT_CUSTOMS_CONFIG.countries[0]?.permitNote);
  });

  // 폼에서 원화 환율을 바꿔도 1로 고정되는지 봅니다.
  it('원화 환율은 항상 1로 고정한다', () => {
    const form = toForm(DEFAULT_CUSTOMS_CONFIG);
    form.exchangeRates.KRW = 999;
    expect(fromForm(form, DEFAULT_CUSTOMS_CONFIG).exchangeRates.KRW).toBe(1);
  });
});
