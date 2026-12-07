// 실제 시드 도검으로 확인합니다.
import { SEED_SWORDS } from '@snb/mocks';

// 테스트 대상입니다.
import { localizeForLocale, orderLineName } from './localize';

// 첫 번째 시드 도검(쌍수도)입니다.
const seed = SEED_SWORDS[0]!;

describe('localizeForLocale', () => {
  it('영어 화면은 도검에 담긴 영어 글을 쓴다', () => {
    // 영어 요약이 시드에 담긴 영어 번역과 같아야 합니다.
    expect(localizeForLocale(seed, 'en').summary).toBe(seed.translations?.en?.summary);
  });

  it('어드민에서 영어 글을 비운 도검(빈 translations)은 한국어 원문을 쓴다', () => {
    // 어드민이 영어 글을 비운 경우를 흉내 냅니다.
    const cleared = { ...seed, translations: {} };
    const sword = localizeForLocale(cleared, 'en');
    // 이름은 영문 이름(nameEn)을, 요약은 한국어 원문을 씁니다.
    expect(sword.name).toBe('Ssangsudo');
    expect(sword.summary).toBe(seed.summary);
  });
});

describe('orderLineName', () => {
  it('영어 화면은 주문할 때 남긴 영어 이름을 쓴다', () => {
    // 영어 이름이 있으면 그것을 씁니다.
    expect(orderLineName({ name: '쌍수도', nameEn: 'Ssangsudo' }, 'en')).toBe('Ssangsudo');
  });

  it('영어 이름이 없는 예전 주문 줄과 한국어 화면은 저장된 이름을 쓴다', () => {
    // 영어 이름이 없으면 저장된 이름을, 한국어 화면이면 한국어 이름을 씁니다.
    expect(orderLineName({ name: '쌍수도' }, 'en')).toBe('쌍수도');
    expect(orderLineName({ name: '쌍수도', nameEn: 'Ssangsudo' }, 'ko')).toBe('쌍수도');
  });
});
