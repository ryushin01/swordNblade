// 사이트 주소입니다.
import { SITE } from '@/shared/config';

// 도검 타입입니다.
import type { Sword } from '@snb/domain';

/**
 * 도검별 공유 이미지 주소입니다. 파일은 scripts/generate-og.mjs로 만듭니다.
 */
export const swordOgImage = (slug: string) => `/og/swords/${slug}.jpg`;

/**
 * 상품 구조화 데이터(schema.org Product)를 만듭니다. 검색 엔진이 "이 화면은 상품"임을 알게 하는 JSON입니다.
 * script 안에 바로 넣을 수 있게 '<'를 바꿔 돌려줍니다(글 속에 </script>가 있으면 script가 닫혀 버리는 것을 막음).
 * 가상 쇼핑몰이라 검색 결과에 실제 판매처럼 보이지 않도록 가격·재고(offers)는 넣지 않습니다.
 */
export function productJsonLd(sword: Sword, locale: string): string {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: sword.name,
    description: sword.summary,
    // 이미지와 주소는 절대 주소로 적습니다.
    image: `${SITE.url}${swordOgImage(sword.slug)}`,
    url: `${SITE.url}${locale === 'en' ? '/en' : ''}/swords/${sword.slug}`,
    // '<'를 유니코드 표기(<)로 바꿉니다. JSON으로는 같은 뜻이라 내용은 그대로입니다.
  }).replace(/</g, '\\u003c');
}
