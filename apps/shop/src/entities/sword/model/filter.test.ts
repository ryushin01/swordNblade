import { priceOf, type Sword } from '@snb/domain';
import { SEED_SWORDS } from '@snb/mocks';

import { filterSwords, paginate, toPage, toSale, toSwordKind, toSwordSort } from './filter';

const NOW = Date.parse('2026-11-13T12:00:00+09:00');

describe('filterSwords', () => {
  it('한글·영문·원어 이름으로 찾는다(대소문자, 띄어쓰기 무시)', () => {
    expect(filterSwords(SEED_SWORDS, { q: '쌍수' }).map((s) => s.slug)).toEqual(['ssangsudo']);
    // 신화·전설의 엑스칼리버 뒤에 Fate 시리즈의 두 자루(Excalibur (Fate), Excalibur (Fate/Prototype))가 함께 나옵니다.
    expect(filterSwords(SEED_SWORDS, { q: 'EXCALIBUR' }).map((s) => s.slug)).toEqual([
      'excalibur',
      'excalibur-fate',
      'excalibur-prototype',
    ]);
    expect(filterSwords(SEED_SWORDS, { q: '草薙' }).map((s) => s.slug)).toEqual(['kusanagi']);
    expect(filterSwords(SEED_SWORDS, { q: '바이킹소드' }).map((s) => s.slug)).toEqual(['viking-sword']);
  });

  it('자모가 나뉜(NFD) 한글 검색어도 찾는다', () => {
    expect(filterSwords(SEED_SWORDS, { q: '쌍수도'.normalize('NFD') }).map((s) => s.slug)).toEqual(['ssangsudo']);
  });

  it('분류 이름으로도 찾는다', () => {
    expect(filterSwords(SEED_SWORDS, { q: '신화·전설' })).toHaveLength(
      SEED_SWORDS.filter((s) => s.category === 'legend').length,
    );
  });

  it('전설 금속은 금속 이름(한·영·원어)과 분류 이름으로 찾고, 형태로 거를 수 있다', () => {
    expect(filterSwords(SEED_SWORDS, { q: '미스릴' }).map((s) => s.slug)).toEqual([
      'mithril-longsword',
      'mithril-dagger',
      'mithril-rapier',
      'mithril-greatsword',
      'mithril-curved',
    ]);
    expect(filterSwords(SEED_SWORDS, { q: 'orichalcum' })).toHaveLength(5);
    expect(filterSwords(SEED_SWORDS, { q: '緋緋色金' })).toHaveLength(4);
    expect(filterSwords(SEED_SWORDS, { q: '전설 금속' })).toHaveLength(35);
    expect(filterSwords(SEED_SWORDS, { q: '아다만트', kind: 'great' }).map((s) => s.slug)).toEqual([
      'adamant-greatsword',
    ]);
  });

  it('칠지도를 한글·한자·영어 이름으로 찾는다', () => {
    for (const q of ['칠지도', '七支刀', 'seven-branched']) {
      expect(
        filterSwords(SEED_SWORDS, { q }).map((s) => s.slug),
        q,
      ).toEqual(['chiljido']);
    }
  });

  it('가격·길이로 정렬하고, 원본 배열은 바꾸지 않는다', () => {
    const before = SEED_SWORDS.map((s) => s.id);
    const asc = filterSwords(SEED_SWORDS, { sort: 'price-asc', now: NOW });
    expect(priceOf(asc[0]!, NOW).price).toBe(Math.min(...SEED_SWORDS.map((s) => priceOf(s, NOW).price)));
    expect(filterSwords(SEED_SWORDS, { sort: 'length-desc' })[0]?.specs.totalLength).toBe(
      Math.max(...SEED_SWORDS.map((s) => s.specs.totalLength)),
    );
    expect(SEED_SWORDS.map((s) => s.id)).toEqual(before);
  });

  it('가격 정렬과 할인 거르기는 그 시각의 판매가로 한다', () => {
    const base = SEED_SWORDS[0]!;
    const onSale: Sword = {
      ...base,
      id: 'a',
      slug: 'a',
      price: 100_000,
      discount: { rate: 50, startsAt: '2026-11-01' },
    };
    const plain: Sword = { ...base, id: 'b', slug: 'b', price: 60_000 };
    const swords = [plain, onSale];
    expect(filterSwords(swords, { sort: 'price-asc', now: NOW }).map((s) => s.id)).toEqual(['a', 'b']);
    expect(filterSwords(swords, { sale: true, now: NOW }).map((s) => s.id)).toEqual(['a']);
    // 할인 시작 전에는 정가로 정렬하고, 할인 중인 도검으로 거르지 않습니다.
    const before = Date.parse('2026-10-31T23:59:00+09:00');
    expect(filterSwords(swords, { sort: 'price-asc', now: before }).map((s) => s.id)).toEqual(['b', 'a']);
    expect(filterSwords(swords, { sale: true, now: before })).toEqual([]);
  });

  it('주소의 sale=1만 할인 거르기로 본다', () => {
    expect(toSale('1')).toBe(true);
    expect(toSale('true')).toBe(false);
    expect(toSale(undefined)).toBe(false);
  });

  it('모르는 정렬 값은 추천순으로 본다', () => {
    expect(toSwordSort('nope')).toBe('recommended');
    expect(toSwordSort('price-desc')).toBe('price-desc');
  });

  it('형태로 거르고, 형태 이름으로도 찾는다', () => {
    const daggers = filterSwords(SEED_SWORDS, { kind: 'dagger' });
    expect(daggers.length).toBeGreaterThan(0);
    expect(daggers.every((s) => s.kind === 'dagger')).toBe(true);
    expect(filterSwords(SEED_SWORDS, { q: '연습용' }).every((s) => s.kind === 'training')).toBe(true);
    expect(toSwordKind('nope')).toBeUndefined();
  });
});

describe('paginate', () => {
  const items = Array.from({ length: 50 }, (_, i) => i);

  it('24개씩 나누고 몇 번째부터 몇 번째인지 알려 준다', () => {
    expect(paginate(items, 1)).toMatchObject({ page: 1, pages: 3, from: 1, to: 24 });
    expect(paginate(items, 3)).toMatchObject({ items: [48, 49], page: 3, from: 49, to: 50 });
  });

  it('범위를 벗어난 쪽은 마지막 쪽으로, 잘못된 값은 1쪽으로 본다', () => {
    expect(paginate(items, 99).page).toBe(3);
    expect(paginate([], 2)).toMatchObject({ page: 1, pages: 1, items: [] });
    expect(toPage('abc')).toBe(1);
    expect(toPage('-3')).toBe(1);
    expect(toPage('2')).toBe(2);
  });
});
