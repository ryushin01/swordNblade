// 파일이 있는지 확인하는 Node.js 기능과 경로 도구입니다.
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

// 실제 시드 도검입니다.
import { SEED_SWORDS } from '@snb/mocks';

// 테스트 대상입니다.
import { productJsonLd, swordOgImage } from './product-json-ld';

describe('productJsonLd', () => {
  // 첫 번째 시드 도검(쌍수도)으로 확인합니다.
  const sword = SEED_SWORDS[0]!;

  it('이름과 언어별 주소를 담고, 가격·재고는 넣지 않는다', () => {
    // 만든 JSON 문자열을 다시 객체로 풀어 내용을 봅니다.
    const data = JSON.parse(productJsonLd(sword, 'en')) as {
      name: string;
      url: string;
      offers: Record<string, unknown>;
    };
    expect(data.name).toBe(sword.name);
    // 영어 화면이면 주소에 /en이 들어갑니다.
    expect(data.url).toMatch(/\/en\/swords\/ssangsudo$/);
    // 가격·재고(offers)는 들어 있지 않아야 합니다.
    expect(productJsonLd(sword, 'en')).not.toContain('offers');
  });

  it('글 속의 < 를 그대로 내보내지 않는다', () => {
    // 이름에 </script>를 넣어, script를 닫아 버리는 공격 모양을 흉내 냅니다.
    const output = productJsonLd({ ...sword, name: '</script><b>' }, 'ko');
    // 결과 문자열에 '<'가 그대로 있으면 안 됩니다.
    expect(output).not.toContain('<');
    // 그래도 JSON으로 풀면 원래 글자가 그대로 나와야 합니다.
    expect((JSON.parse(output) as { name: string }).name).toBe('</script><b>');
  });

  it('모든 시드 도검에 공유 이미지 파일이 있다', () => {
    // 모든 시드 도검의 공유 이미지 파일이 실제로 있는지 봅니다. 도검을 더하고 이미지를 안 만들면 여기서 실패합니다.
    const missing = SEED_SWORDS.filter((item) => !existsSync(resolve(`public${swordOgImage(item.slug)}`)));
    expect(missing.map((item) => item.slug)).toEqual([]);
  });
});
