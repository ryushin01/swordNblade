// Mock DB가 localStorage에 저장·공유되는지, 예전 시드로 저장된 데이터를 새 시드에 맞게 옮기는지 검사합니다.
// 테스트는 describe(묶음) 안의 it(한 가지 약속)으로 이루어지고, expect로 "이래야 한다"를 적습니다.
// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';

import {
  CATALOG_V11_IDS,
  CATALOG_V12_IDS,
  CATALOG_V13_IDS,
  CATALOG_V14_IDS,
  CATALOG_V15_IDS,
  CATALOG_V18_IDS,
  CATALOG_V20_IDS,
} from './catalog';
import { SEED_SWORDS } from './seed';
import { createDb } from './seed-bundle';

import type { Sword } from '@snb/domain';

const withoutDiscount = (sword: Sword): Sword => {
  const copy = { ...sword };
  delete copy.discount;
  return copy;
};

describe('createDb (localStorage 공유)', () => {
  // 테스트마다 저장소를 비워 앞 테스트의 데이터가 남지 않게 합니다.
  beforeEach(() => localStorage.clear());

  it('같은 키를 쓰는 다른 앱(DB 인스턴스)이 바꾼 내용을 다음 읽기에서 본다', () => {
    const shop = createDb({ storageKey: 'test-db' });
    const admin = createDb({ storageKey: 'test-db' });
    expect(shop.read().swords[0]?.price).toBe(17_600_000);

    admin.write((state) => ({
      ...state,
      swords: state.swords.map((sword, index) => (index === 0 ? { ...sword, price: 7_000_000 } : sword)),
    }));

    expect(shop.read().swords[0]?.price).toBe(7_000_000);
  });

  it.each([
    ['모양이 다른 JSON', '{}'],
    ['깨진 JSON', '{"swords":'],
  ])('저장된 값이 %s이면 무시하고 메모리 상태를 쓴다', (_, raw) => {
    const db = createDb({ storageKey: 'test-db' });
    localStorage.setItem('test-db', raw);
    expect(db.read().swords).toHaveLength(SEED_SWORDS.length);
    expect(createDb({ storageKey: 'test-db' }).read().swords).toHaveLength(SEED_SWORDS.length);
  });

  it('저장된 값이 없으면 지금 메모리 상태를 유지한다(시드로 되돌리지 않음)', () => {
    const db = createDb({ storageKey: 'test-db' });
    db.write((state) => ({ ...state, orders: [] }));
    localStorage.clear();
    expect(db.read().orders).toEqual([]);
  });
});

describe('migrateSeed (시드 버전)', () => {
  // 테스트마다 저장소를 비워 앞 테스트의 데이터가 남지 않게 합니다.
  beforeEach(() => localStorage.clear());

  it('예전 시드 데이터는 그림·설명을 새 시드로 바꾸고 가격·재고는 둔다', () => {
    const fresh = createDb({ storageKey: 'test-db' }).read();
    const legacy = {
      ...fresh,
      seedVersion: undefined,
      swords: fresh.swords.map((sword, index) =>
        index === 0 ? { ...sword, price: 7_777_000, stock: 9, art: { ...sword.art, tassel: '#000000' } } : sword,
      ),
    };
    localStorage.setItem('test-db', JSON.stringify(legacy));

    const migrated = createDb({ storageKey: 'test-db' }).read();
    const first = migrated.swords[0]!;
    expect(first.price).toBe(7_777_000);
    expect(first.stock).toBe(9);
    expect(first.art.tassel).toBeUndefined();
    expect(first.art.blade.sleeve).toBeDefined();
    expect(JSON.parse(localStorage.getItem('test-db')!).seedVersion).toBe(migrated.seedVersion);
  });

  it('새 시드에만 있는 도검은 더하고, 어드민에서 만든 도검은 남긴다', () => {
    const fresh = createDb({ storageKey: 'test-db' }).read();
    const custom = { ...fresh.swords[1]!, id: 'custom-1', slug: 'custom' };
    // 버전 1 데이터에는 처음 16점이 있었습니다. 그 뒤 시드에 들어온 도검은 모두 더해져야 합니다.
    const legacy = { ...fresh, seedVersion: 1, swords: [...fresh.swords.slice(0, 16), custom] };
    localStorage.setItem('test-db', JSON.stringify(legacy));

    const ids = createDb({ storageKey: 'test-db' })
      .read()
      .swords.map((sword) => sword.id);
    expect(ids).toContain('custom-1');
    expect(ids.length).toBe(fresh.swords.length + 1);
  });

  it('출처를 바로잡은 도검은 예전 데이터의 원어·영어 이름과 출고국도 바꾸고, 뺀 도검은 지운다', () => {
    const fresh = createDb({ storageKey: 'test-db' }).read();
    const legacy = {
      ...fresh,
      seedVersion: 5,
      swords: [
        ...fresh.swords.map((sword) =>
          sword.id === 'sw-kuruchi' ? { ...sword, origin: 'IQ' as const, nameEn: 'Kuruchi', price: 1 } : sword,
        ),
        { ...fresh.swords[0]!, id: 'sw-hwer', slug: 'hwer' },
      ],
    };
    localStorage.setItem('test-db', JSON.stringify(legacy));
    const swords = createDb({ storageKey: 'test-db' }).read().swords;
    const kuruchi = swords.find((sword) => sword.id === 'sw-kuruchi')!;
    expect(kuruchi.origin).toBe('TR');
    expect(kuruchi.nameEn).toBe('Copper Cutter of Heaven and Earth');
    expect(kuruchi.price).toBe(1);
    expect(swords.some((sword) => sword.id === 'sw-hwer')).toBe(false);
  });

  it('어드민에서 지운 시드 도검은 되살리지 않고, 그 뒤 시드 버전에 들어온 도검만 더한다', () => {
    const fresh = createDb({ storageKey: 'test-db' }).read();
    const legacy = {
      ...fresh,
      seedVersion: 5,
      swords: fresh.swords.filter((sword) => !['sw-002', 'sw-tachi', 'sw-dojigiri'].includes(sword.id)),
    };
    localStorage.setItem('test-db', JSON.stringify(legacy));
    const ids = createDb({ storageKey: 'test-db' })
      .read()
      .swords.map((sword) => sword.id);
    expect(ids).not.toContain('sw-002');
    expect(ids).not.toContain('sw-tachi');
    expect(ids).toContain('sw-dojigiri');
  });

  it('삼인검이 남은 예전 데이터는 삼인검을 지우고 본국검을 채운다', () => {
    const fresh = createDb({ storageKey: 'test-db' }).read();
    const legacy = {
      ...fresh,
      seedVersion: 4,
      swords: [
        ...fresh.swords.filter((sword) => sword.id !== 'sw-bongukgeom'),
        { ...fresh.swords[0]!, id: 'sw-samingeom', slug: 'samingeom' },
      ],
    };
    localStorage.setItem('test-db', JSON.stringify(legacy));
    const ids = createDb({ storageKey: 'test-db' })
      .read()
      .swords.map((sword) => sword.id);
    expect(ids).toContain('sw-bongukgeom');
    expect(ids).not.toContain('sw-samingeom');
  });

  it('쌍수도 가격은 옛 기본값일 때만 새 가격으로 바꾸고, 어드민에서 고친 가격은 둔다', () => {
    const fresh = createDb({ storageKey: 'test-db' }).read();
    const legacy = (price: number) => ({
      ...fresh,
      seedVersion: 8,
      swords: fresh.swords.map((sword) => (sword.id === 'sw-001' ? { ...sword, price } : sword)),
    });
    localStorage.setItem('test-db', JSON.stringify(legacy(6_800_000)));
    expect(createDb({ storageKey: 'test-db' }).read().swords[0]?.price).toBe(17_600_000);
    localStorage.setItem('test-db', JSON.stringify(legacy(7_000_000)));
    expect(createDb({ storageKey: 'test-db' }).read().swords[0]?.price).toBe(7_000_000);
  });

  it('가격·출처 보정 뒤의 데이터(버전 10)에서 어드민이 정한 쌍수도 가격과 쿠루찌 원어·출고국은 다시 바꾸지 않는다', () => {
    const fresh = createDb({ storageKey: 'test-db' }).read();
    const current = {
      ...fresh,
      seedVersion: 10,
      swords: fresh.swords.map((sword) => {
        if (sword.id === 'sw-001') return { ...sword, price: 6_800_000 };
        if (sword.id === 'sw-kuruchi') return { ...sword, origin: 'IQ' as const, nameEn: 'Kuruchi' };
        return sword;
      }),
    };
    localStorage.setItem('test-db', JSON.stringify(current));
    const swords = createDb({ storageKey: 'test-db' }).read().swords;
    expect(swords.find((sword) => sword.id === 'sw-001')?.price).toBe(6_800_000);
    expect(swords.find((sword) => sword.id === 'sw-kuruchi')).toMatchObject({ origin: 'IQ', nameEn: 'Kuruchi' });
  });

  it('쌍수도의 제원은 무예도보통지의 치수(6척 5촌, 2근 8냥)이고, 예전 데이터도 그 값으로 바뀐다', () => {
    const fresh = createDb({ storageKey: 'test-db' }).read();
    const legacy = {
      ...fresh,
      seedVersion: 20,
      swords: fresh.swords.map((sword) =>
        sword.id === 'sw-001'
          ? { ...sword, stock: 1, specs: { ...sword.specs, bladeLength: 960, totalLength: 1330, weight: 2100 } }
          : sword,
      ),
    };
    localStorage.setItem('test-db', JSON.stringify(legacy));
    const sword = createDb({ storageKey: 'test-db' }).read().swords[0];
    expect(sword?.specs).toMatchObject({ bladeLength: 1040, totalLength: 1350, weight: 1500 });
    expect(sword?.stock).toBe(1);
  });

  it('할인이 생기기 전 데이터에는 시드 할인을 채우고, 어드민에서 정한 할인은 둔다', () => {
    const fresh = createDb({ storageKey: 'test-db' }).read();
    const seeded = fresh.swords.find((sword) => sword.id === 'sw-006')?.discount;
    expect(seeded).toBeDefined();
    const legacy = {
      ...fresh,
      seedVersion: 9,
      swords: fresh.swords.map((sword) =>
        sword.id === 'sw-009' ? { ...sword, discount: { rate: 30 } } : withoutDiscount(sword),
      ),
    };
    localStorage.setItem('test-db', JSON.stringify(legacy));
    const swords = createDb({ storageKey: 'test-db' }).read().swords;
    expect(swords.find((sword) => sword.id === 'sw-006')?.discount).toEqual(seeded);
    expect(swords.find((sword) => sword.id === 'sw-009')?.discount).toEqual({ rate: 30 });
  });

  it('1.0.0(시드 버전 10) 데이터에는 1.1.0에 더한 단검·대검·판타지 도검을 뒤에 붙이고, 고친 판매 정보는 둔다', () => {
    const fresh = createDb({ storageKey: 'test-db' }).read();
    const legacy = {
      ...fresh,
      seedVersion: 10,
      swords: fresh.swords
        .filter((sword) => !CATALOG_V11_IDS.includes(sword.id))
        .map((sword) => (sword.id === 'sw-tanto' ? { ...sword, price: 1_234_000, stock: 0 } : sword)),
    };
    localStorage.setItem('test-db', JSON.stringify(legacy));
    const swords = createDb({ storageKey: 'test-db' }).read().swords;
    expect(swords).toHaveLength(SEED_SWORDS.length);
    expect(swords.slice(-CATALOG_V11_IDS.length).map((sword) => sword.id)).toEqual(CATALOG_V11_IDS);
    expect(swords.find((sword) => sword.id === 'sw-tanto')).toMatchObject({ price: 1_234_000, stock: 0 });
  });

  it('1.1.0(시드 버전 11) 데이터에서는 원작 합체검으로 바꾼 삼합 대검을 지우고, 게임·작품 속 검 10점을 뒤에 붙인다', () => {
    const fresh = createDb({ storageKey: 'test-db' }).read();
    const threefold = { ...fresh.swords[0]!, id: 'sw-threefold-greatsword', slug: 'threefold-greatsword' };
    const legacy = {
      ...fresh,
      seedVersion: 11,
      swords: [
        ...fresh.swords.filter((sword) => ![...CATALOG_V12_IDS, ...CATALOG_V13_IDS].includes(sword.id)),
        threefold,
      ],
    };
    localStorage.setItem('test-db', JSON.stringify(legacy));
    const swords = createDb({ storageKey: 'test-db' }).read().swords;
    expect(swords.some((sword) => sword.id === 'sw-threefold-greatsword')).toBe(false);
    expect(swords.slice(-(CATALOG_V12_IDS.length + CATALOG_V13_IDS.length)).map((sword) => sword.id)).toEqual([
      ...CATALOG_V12_IDS,
      ...CATALOG_V13_IDS,
    ]);
    expect(swords).toHaveLength(SEED_SWORDS.length);
  });

  it('1.2.0(시드 버전 12) 데이터에는 Fate 시리즈와 다른 작품의 검 27점을 뒤에 붙인다', () => {
    const fresh = createDb({ storageKey: 'test-db' }).read();
    const legacy = {
      ...fresh,
      seedVersion: 12,
      swords: fresh.swords.filter((sword) => !CATALOG_V13_IDS.includes(sword.id)),
    };
    localStorage.setItem('test-db', JSON.stringify(legacy));
    const swords = createDb({ storageKey: 'test-db' }).read().swords;
    expect(swords).toHaveLength(SEED_SWORDS.length);
    expect(swords.slice(-CATALOG_V13_IDS.length).map((sword) => sword.id)).toEqual(CATALOG_V13_IDS);
  });

  it('할인을 넣은 뒤의 데이터에서 어드민이 지운 할인은 되살리지 않는다', () => {
    const fresh = createDb({ storageKey: 'test-db' }).read();
    const current = {
      ...fresh,
      swords: fresh.swords.map(withoutDiscount),
    };
    localStorage.setItem('test-db', JSON.stringify(current));
    expect(
      createDb({ storageKey: 'test-db' })
        .read()
        .swords.some((sword) => sword.discount),
    ).toBe(false);
  });
});

describe('시드 버전 14', () => {
  // 테스트마다 저장소를 비워 앞 테스트의 데이터가 남지 않게 합니다.
  beforeEach(() => localStorage.clear());

  it('1.4.0(시드 버전 13) 데이터에는 「가공의 도검」 3단계 1차 16점을 뒤에 붙인다', () => {
    const fresh = createDb({ storageKey: 'test-db' }).read();
    const legacy = {
      ...fresh,
      seedVersion: 13,
      swords: fresh.swords.filter((sword) => !CATALOG_V14_IDS.includes(sword.id)),
    };
    localStorage.setItem('test-db', JSON.stringify(legacy));
    const swords = createDb({ storageKey: 'test-db' }).read().swords;
    expect(swords).toHaveLength(SEED_SWORDS.length);
    expect(swords.slice(-CATALOG_V14_IDS.length).map((sword) => sword.id)).toEqual(CATALOG_V14_IDS);
  });
});

describe('시드 버전 15', () => {
  // 테스트마다 저장소를 비워 앞 테스트의 데이터가 남지 않게 합니다.
  beforeEach(() => localStorage.clear());

  it('1.5.0(시드 버전 14) 데이터에는 3단계 2차 30점을 뒤에 붙인다', () => {
    const fresh = createDb({ storageKey: 'test-db' }).read();
    const legacy = {
      ...fresh,
      seedVersion: 14,
      swords: fresh.swords.filter((sword) => !CATALOG_V15_IDS.includes(sword.id)),
    };
    localStorage.setItem('test-db', JSON.stringify(legacy));
    const swords = createDb({ storageKey: 'test-db' }).read().swords;
    expect(swords).toHaveLength(SEED_SWORDS.length);
    expect(swords.slice(-CATALOG_V15_IDS.length).map((sword) => sword.id)).toEqual(CATALOG_V15_IDS);
  });
});

describe('시드 버전 18', () => {
  // 테스트마다 저장소를 비워 앞 테스트의 데이터가 남지 않게 합니다.
  beforeEach(() => localStorage.clear());

  it('1.9.0(시드 버전 17) 데이터에는 미뤘던 검 5점을 뒤에 붙인다', () => {
    const fresh = createDb({ storageKey: 'test-db' }).read();
    const legacy = {
      ...fresh,
      seedVersion: 17,
      swords: fresh.swords.filter((sword) => !CATALOG_V18_IDS.includes(sword.id)),
    };
    localStorage.setItem('test-db', JSON.stringify(legacy));
    const swords = createDb({ storageKey: 'test-db' }).read().swords;
    expect(swords).toHaveLength(SEED_SWORDS.length);
    expect(swords.slice(-CATALOG_V18_IDS.length).map((sword) => sword.id)).toEqual(CATALOG_V18_IDS);
  });
});

describe('시드 버전 20', () => {
  // 테스트마다 저장소를 비워 앞 테스트의 데이터가 남지 않게 합니다.
  beforeEach(() => localStorage.clear());

  it('1.15.x(시드 버전 19) 데이터에는 전설 금속과 칠지도 등 40점을 뒤에 붙인다', () => {
    const fresh = createDb({ storageKey: 'test-db' }).read();
    const legacy = {
      ...fresh,
      seedVersion: 19,
      swords: fresh.swords.filter((sword) => !CATALOG_V20_IDS.includes(sword.id)),
    };
    localStorage.setItem('test-db', JSON.stringify(legacy));
    const swords = createDb({ storageKey: 'test-db' }).read().swords;
    expect(swords).toHaveLength(SEED_SWORDS.length);
    expect(swords.slice(-CATALOG_V20_IDS.length).map((sword) => sword.id)).toEqual(CATALOG_V20_IDS);
  });
});

describe('번역을 두기 전 데이터', () => {
  // 테스트마다 저장소를 비워 앞 테스트의 데이터가 남지 않게 합니다.
  beforeEach(() => localStorage.clear());

  it('번역 속성이 없는 시드 도검은 읽을 때 시드 번역을 채우고, 비운 번역과 어드민에서 만든 도검은 둔다', () => {
    const fresh = createDb({ storageKey: 'test-db' }).read();
    const withoutTranslations = (sword: Sword): Sword => {
      const copy = { ...sword };
      delete copy.translations;
      return copy;
    };
    const legacy = {
      ...fresh,
      swords: [
        withoutTranslations(fresh.swords[0]!),
        { ...fresh.swords[1]!, translations: {} },
        ...fresh.swords.slice(2),
        withoutTranslations({ ...fresh.swords[0]!, id: 'sw-custom' }),
      ],
    };
    localStorage.setItem('test-db', JSON.stringify(legacy));

    const swords = createDb({ storageKey: 'test-db' }).read().swords;
    expect(swords[0]?.translations).toEqual(SEED_SWORDS[0]?.translations);
    expect(swords[1]?.translations).toEqual({});
    expect(swords.at(-1)?.translations).toBeUndefined();
    expect((JSON.parse(localStorage.getItem('test-db')!) as { swords: Sword[] }).swords[0]?.translations).toEqual(
      SEED_SWORDS[0]?.translations,
    );
  });
});
