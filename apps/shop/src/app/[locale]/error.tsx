// 'use client': 오류 경계는 클라이언트 컴포넌트여야 합니다.
'use client';

// 이 언어 구간([locale]) 아래 화면에서 오류가 나면 보이는 화면입니다. 본체는 _app/error에 있습니다.
export { RouteError as default } from '@/_app/error';
