// 모든 화면을 감싸는 루트 레이아웃입니다. [locale]은 주소의 언어(ko·en) 자리입니다.
// Next.js는 layout 파일의 default export(레이아웃)와 generateMetadata·generateStaticParams·viewport를 이름으로 읽습니다.
export { RootLayout as default, generateMetadata, generateStaticParams, viewport } from '@/_app';
