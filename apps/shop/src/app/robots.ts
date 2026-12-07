// /robots.txt를 만드는 함수입니다. Next.js는 이 파일의 default export를 불러 결과를 robots.txt로 내보냅니다.
export { buildRobots as default } from '@/_app/seo/robots';

// 정적 내보내기(STATIC_EXPORT=1)가 읽도록 라우트 파일에 직접 적습니다. 'force-static'은 빌드할 때 한 번만 만들라는 뜻입니다.
export const dynamic = 'force-static';
