// RSS 핸들러를 만드는 함수입니다.
import { createFeedHandler } from '@/_app/seo/feed-route';

// 빌드할 때 한 번 만들어 정적 파일로 둡니다.
export const dynamic = 'force-static';

// 한국어 RSS 피드(/feed.xml)입니다. route 파일은 화면 대신 응답(여기서는 XML)을 돌려줍니다.
export const GET = createFeedHandler('ko');
