// next-intl이 주는 미들웨어 생성 함수입니다. 요청이 화면에 닿기 전에 주소의 언어를 처리합니다.
import createMiddleware from 'next-intl/middleware';

// 지원 언어와 주소 규칙입니다.
import { routing } from './shared/i18n';

/**
 * 언어 경로를 처리하는 프록시(Next.js 16에서 middleware의 새 이름)입니다. 서버 모드에서만 동작합니다.
 * 예: /ko/cart로 들어오면 /cart로 고쳐 주고, /en/cart는 영어 화면으로 보냅니다.
 */
export default createMiddleware(routing);

// 이 프록시를 거칠 주소를 정합니다.
export const config = {
  // 정규식의 (?!…)는 "…로 시작하지 않는"이라는 뜻입니다. 어드민·Storybook·API·Next 내부 파일·확장자가 있는 정적 파일은 건드리지 않습니다.
  matcher: ['/((?!api|admin|storybook|_next|_vercel|.*\\..*).*)'],
};
