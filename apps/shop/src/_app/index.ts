// _app 층의 공개 API입니다. app/[locale]/layout.tsx가 이것들을 그대로 다시 내보냅니다.
// (오류 화면은 클라이언트 컴포넌트라 _app/error에서 따로 내보냅니다.)
export { generateMetadata, generateStaticParams, RootLayout, viewport } from './layout/root-layout';
