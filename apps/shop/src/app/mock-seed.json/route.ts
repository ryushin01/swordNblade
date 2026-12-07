// Mock API가 처음 받는 시드 JSON(/mock-seed.json)입니다.
export { GET } from '@/_app/mock-seed/route';

// Next.js는 dynamic을 다시 내보내면(export … from) 읽지 못하므로 라우트 파일에 직접 적습니다.
export const dynamic = 'force-static';
