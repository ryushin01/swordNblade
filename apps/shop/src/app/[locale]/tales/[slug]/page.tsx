// 검 이야기 한 편의 화면(/tales/[slug])입니다.
export {
  TalePage as default,
  generateTaleMetadata as generateMetadata,
  generateTaleStaticParams as generateStaticParams,
} from '@/_pages/tales';

// 미리 만든 이야기만 엽니다. 없는 주소는 404입니다.
export const dynamicParams = false;
