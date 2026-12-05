import { publicPathname } from './route-boundary';

describe('publicPathname', () => {
  it('한국어 접두어(/ko)를 떼서 접두어 없는 주소와 같게 맞춘다(정적 내보내기에서 처음 열 때)', () => {
    expect(publicPathname('/ko')).toBe('/');
    expect(publicPathname('/ko/swords/hwando')).toBe('/swords/hwando');
  });

  it('접두어가 없는 주소와 영어(/en) 주소, /ko로 시작하는 다른 이름은 그대로 둔다', () => {
    expect(publicPathname('/')).toBe('/');
    expect(publicPathname('/swords/hwando')).toBe('/swords/hwando');
    expect(publicPathname('/en/compare')).toBe('/en/compare');
    expect(publicPathname('/koreana')).toBe('/koreana');
  });
});
