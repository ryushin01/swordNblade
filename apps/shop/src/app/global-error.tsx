// src/app 폴더는 Next.js가 "주소"로 읽는 곳입니다. 이 프로젝트는 여기에 코드를 두지 않고 FSD 층(_app·_pages)의 것을 다시 내보내기만 합니다.
// 'use client': 오류 경계는 클라이언트 컴포넌트여야 합니다.
'use client';

// 루트 레이아웃까지 실패했을 때의 화면입니다. 문서(html·body)를 직접 그리는 본체는 _app/error에 있습니다.
export { GlobalError as default } from '@/_app/error';
