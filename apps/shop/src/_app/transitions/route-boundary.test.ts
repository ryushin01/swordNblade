// 테스트 대상입니다.
import { publicPathname } from './route-boundary';

describe('publicPathname', () => {
  it('한국어 접두어(/ko)를 떼서 접두어 없는 주소와 같게 맞춘다(정적 내보내기에서 처음 열 때)', () => {
    // /ko와 /ko/… 는 접두어를 뗍니다.
    expect(publicPathname('/ko')).toBe('/');
    expect(publicPathname('/ko/swords/hwando')).toBe('/swords/hwando');
  });

  it('접두어가 없는 주소와 영어(/en) 주소, /ko로 시작하는 다른 이름은 그대로 둔다', () => {
    // 그 밖의 주소는 그대로입니다. '/koreana'처럼 /ko로 시작만 하는 이름을 잘못 자르지 않는지도 봅니다.
    expect(publicPathname('/')).toBe('/');
    expect(publicPathname('/swords/hwando')).toBe('/swords/hwando');
    expect(publicPathname('/en/compare')).toBe('/en/compare');
    expect(publicPathname('/koreana')).toBe('/koreana');
  });
});
