// 판매가 계산 함수와 도검 타입입니다.
import { priceOf, type Sword } from '@snb/domain';
// 실제 시드 도검 전체로 검색·정렬을 확인합니다.
import { SEED_SWORDS } from '@snb/mocks';

// 테스트 대상입니다.
import { filterSwords, paginate, toPage, toSale, toSwordKind, toSwordSort } from './filter';

// 테스트의 기준 시각입니다. 고정해 두면 언제 돌려도 결과가 같습니다.
const NOW = Date.parse('2026-11-13T12:00:00+09:00');

describe('filterSwords', () => {
  it('한글·영문·원어 이름으로 찾는다(대소문자, 띄어쓰기 무시)', () => {
    // 한글 일부만 넣어도 찾습니다. 결과는 주소 이름(slug)으로 비교합니다.
    expect(filterSwords(SEED_SWORDS, { q: '쌍수' }).map((s) => s.slug)).toEqual(['ssangsudo']);
    // 신화·전설의 엑스칼리버 뒤에 Fate 시리즈의 두 자루(Excalibur (Fate), Excalibur (Fate/Prototype))가 함께 나옵니다.
    expect(filterSwords(SEED_SWORDS, { q: 'EXCALIBUR' }).map((s) => s.slug)).toEqual([
      'excalibur',
      'excalibur-fate',
      'excalibur-prototype',
    ]);
    // 한자 원어 이름으로도 찾습니다.
    expect(filterSwords(SEED_SWORDS, { q: '草薙' }).map((s) => s.slug)).toEqual(['kusanagi']);
    // 띄어쓰기 없이 써도 찾습니다.
    expect(filterSwords(SEED_SWORDS, { q: '바이킹소드' }).map((s) => s.slug)).toEqual(['viking-sword']);
  });

  it('자모가 나뉜(NFD) 한글 검색어도 찾는다', () => {
    // NFD는 한글을 초성·중성·종성으로 풀어 쓴 형태입니다(macOS 파일 이름 등). 이런 검색어도 찾아야 합니다.
    expect(filterSwords(SEED_SWORDS, { q: '쌍수도'.normalize('NFD') }).map((s) => s.slug)).toEqual(['ssangsudo']);
  });

  it('분류 이름으로도 찾는다', () => {
    // 분류 이름으로 찾으면 그 분류의 도검 수와 같아야 합니다.
    expect(filterSwords(SEED_SWORDS, { q: '신화·전설' })).toHaveLength(
      SEED_SWORDS.filter((s) => s.category === 'legend').length,
    );
  });

  it('전설 금속은 금속 이름(한·영·원어)과 분류 이름으로 찾고, 형태로 거를 수 있다', () => {
    // 금속 이름으로 찾으면 그 금속으로 만든 도검들이 시드 순서대로 나옵니다.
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
    // 검색어와 형태 거르기를 함께 씁니다.
    expect(filterSwords(SEED_SWORDS, { q: '아다만트', kind: 'great' }).map((s) => s.slug)).toEqual([
      'adamant-greatsword',
    ]);
  });

  it('칠지도를 한글·한자·영어 이름으로 찾는다', () => {
    // 세 가지 표기를 차례로 돌려 봅니다. expect의 두 번째 인자(q)는 실패했을 때 보여 줄 설명입니다.
    for (const q of ['칠지도', '七支刀', 'seven-branched']) {
      expect(
        filterSwords(SEED_SWORDS, { q }).map((s) => s.slug),
        q,
      ).toEqual(['chiljido']);
    }
  });

  it('가격·길이로 정렬하고, 원본 배열은 바꾸지 않는다', () => {
    // 정렬 전의 순서를 기억해 둡니다.
    const before = SEED_SWORDS.map((s) => s.id);
    const asc = filterSwords(SEED_SWORDS, { sort: 'price-asc', now: NOW });
    // 가격 낮은순의 첫 도검은 전체에서 가장 싼 값이어야 합니다.
    expect(priceOf(asc[0]!, NOW).price).toBe(Math.min(...SEED_SWORDS.map((s) => priceOf(s, NOW).price)));
    // 긴 순의 첫 도검은 가장 긴 도검이어야 합니다.
    expect(filterSwords(SEED_SWORDS, { sort: 'length-desc' })[0]?.specs.totalLength).toBe(
      Math.max(...SEED_SWORDS.map((s) => s.specs.totalLength)),
    );
    // 원본 배열의 순서는 그대로여야 합니다(정렬이 원본을 바꾸지 않음).
    expect(SEED_SWORDS.map((s) => s.id)).toEqual(before);
  });

  it('가격 정렬과 할인 거르기는 그 시각의 판매가로 한다', () => {
    // 시드 도검을 바탕으로 값만 바꾼 가짜 도검 둘을 만듭니다.
    const base = SEED_SWORDS[0]!;
    // 정가 10만 원, 11월 1일부터 50% 할인 → 판매가 5만 원.
    const onSale: Sword = {
      ...base,
      id: 'a',
      slug: 'a',
      price: 100_000,
      discount: { rate: 50, startsAt: '2026-11-01' },
    };
    // 정가 6만 원, 할인 없음.
    const plain: Sword = { ...base, id: 'b', slug: 'b', price: 60_000 };
    const swords = [plain, onSale];
    // 판매가 기준이라 할인 중인 a(5만 원)가 앞에 옵니다.
    expect(filterSwords(swords, { sort: 'price-asc', now: NOW }).map((s) => s.id)).toEqual(['a', 'b']);
    // 할인 중인 도검만 거르면 a만 남습니다.
    expect(filterSwords(swords, { sale: true, now: NOW }).map((s) => s.id)).toEqual(['a']);
    // 할인 시작 전에는 정가로 정렬하고, 할인 중인 도검으로 거르지 않습니다.
    const before = Date.parse('2026-10-31T23:59:00+09:00');
    expect(filterSwords(swords, { sort: 'price-asc', now: before }).map((s) => s.id)).toEqual(['b', 'a']);
    expect(filterSwords(swords, { sale: true, now: before })).toEqual([]);
  });

  it('주소의 sale=1만 할인 거르기로 본다', () => {
    // '1'만 참입니다.
    expect(toSale('1')).toBe(true);
    expect(toSale('true')).toBe(false);
    expect(toSale(undefined)).toBe(false);
  });

  it('모르는 정렬 값은 추천순으로 본다', () => {
    // 목록에 없는 값은 추천순입니다.
    expect(toSwordSort('nope')).toBe('recommended');
    expect(toSwordSort('price-desc')).toBe('price-desc');
  });

  it('형태로 거르고, 형태 이름으로도 찾는다', () => {
    // 단검만 거릅니다.
    const daggers = filterSwords(SEED_SWORDS, { kind: 'dagger' });
    expect(daggers.length).toBeGreaterThan(0);
    expect(daggers.every((s) => s.kind === 'dagger')).toBe(true);
    // 형태 이름('연습용')으로 찾은 결과는 모두 그 형태여야 합니다.
    expect(filterSwords(SEED_SWORDS, { q: '연습용' }).every((s) => s.kind === 'training')).toBe(true);
    expect(toSwordKind('nope')).toBeUndefined();
  });
});

describe('paginate', () => {
  // 0~49가 든 50개짜리 배열입니다.
  const items = Array.from({ length: 50 }, (_, i) => i);

  it('24개씩 나누고 몇 번째부터 몇 번째인지 알려 준다', () => {
    // 1쪽은 1~24번째, 전체 3쪽입니다.
    expect(paginate(items, 1)).toMatchObject({ page: 1, pages: 3, from: 1, to: 24 });
    // 3쪽은 남은 2개(49~50번째)입니다.
    expect(paginate(items, 3)).toMatchObject({ items: [48, 49], page: 3, from: 49, to: 50 });
  });

  it('범위를 벗어난 쪽은 마지막 쪽으로, 잘못된 값은 1쪽으로 본다', () => {
    // 99쪽은 없으므로 마지막 3쪽이 됩니다.
    expect(paginate(items, 99).page).toBe(3);
    // 빈 목록도 1쪽으로 봅니다.
    expect(paginate([], 2)).toMatchObject({ page: 1, pages: 1, items: [] });
    // 숫자가 아니거나 음수면 1쪽입니다.
    expect(toPage('abc')).toBe(1);
    expect(toPage('-3')).toBe(1);
    expect(toPage('2')).toBe(2);
  });
});
