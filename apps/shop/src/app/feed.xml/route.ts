import { createFeedHandler } from '@/_app/seo/feed-route';

export const dynamic = 'force-static';

export const GET = createFeedHandler('ko');
