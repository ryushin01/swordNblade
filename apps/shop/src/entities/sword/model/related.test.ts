// 테스트 대상입니다.
import { relatedSwords } from './related';

// 필요한 세 속성만 가진 가짜 도검을 만드는 함수입니다.
const make = (id: string, category: 'east' | 'west', kind: 'curved' | 'dagger') => ({ id, category, kind });

describe('relatedSwords', () => {
  // 기준 도검(me)과, 형태가 다른 것·지역이 다른 것·같은 지역 같은 형태인 것을 준비합니다.
  const all = [
    make('me', 'east', 'curved'),
    make('other-kind', 'east', 'dagger'),
    make('west', 'west', 'curved'),
    make('same', 'east', 'curved'),
  ];

  it('같은 형태를 앞에 두고, 자기 자신과 다른 지역은 뺀다', () => {
    // 같은 형태(same)가 앞, 다른 형태(other-kind)가 뒤이고 자기 자신과 서양 도검은 빠집니다.
    expect(relatedSwords(all[0]!, all).map((s) => s.id)).toEqual(['same', 'other-kind']);
  });

  it('개수를 제한한다', () => {
    // 1개로 제한하면 가장 앞의 것만 남습니다.
    expect(relatedSwords(all[0]!, all, 1).map((s) => s.id)).toEqual(['same']);
  });
});
