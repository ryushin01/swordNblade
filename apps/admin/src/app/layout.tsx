// src/app은 Next.js가 주소로 읽는 폴더입니다. FSD 층(_app·_pages)의 것을 다시 내보내기만 합니다. 이 파일은 모든 화면을 감싸는 루트 레이아웃입니다.
export { RootLayout as default, metadata } from '@/_app';
