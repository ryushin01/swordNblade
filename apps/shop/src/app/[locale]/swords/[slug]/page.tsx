// 도검 상세 화면(/swords/주소이름)입니다. generateStaticParams가 모든 도검의 주소를 알려 줘 빌드 때 미리 만듭니다.
export {
  SwordPage as default,
  generateSwordMetadata as generateMetadata,
  generateSwordStaticParams as generateStaticParams,
} from '@/_pages/sword';
