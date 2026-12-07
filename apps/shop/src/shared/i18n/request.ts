// hasLocale: 어떤 값이 우리가 지원하는 언어인지 검사하는 함수입니다(타입도 좁혀 줍니다).
import { hasLocale } from 'next-intl';
// getRequestConfig: 요청(또는 빌드)마다 "어떤 언어로, 어떤 번역 파일로 그릴지"를 정하는 next-intl 설정 함수입니다.
import { getRequestConfig } from 'next-intl/server';

// 지원 언어와 기본 언어입니다.
import { routing } from './routing';

// next.config.ts의 next-intl 플러그인이 이 파일의 default export를 읽습니다.
export default getRequestConfig(async ({ requestLocale }) => {
  // 주소에서 읽은 언어입니다([locale] 구간). Promise로 오므로 await 합니다.
  const requested = await requestLocale;
  // 지원하지 않는 언어(오타·없는 언어)면 기본 언어(한국어)로 바꿉니다.
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  return {
    // 이번 렌더에 쓸 언어입니다.
    locale,
    // 할인 기간을 가르는 '지금'입니다. 브라우저는 이 값으로 hydrate한 뒤 자기 시계로 바꿉니다(shared/lib/use-now.ts).
    now: new Date(),
    // 날짜를 한국 시간 기준으로 표시합니다. 서버와 브라우저의 시간대가 달라도 같은 글자가 나옵니다.
    timeZone: 'Asia/Seoul',
    // 번역 파일을 언어에 맞춰 동적으로 불러옵니다. 쓰지 않는 언어의 번역은 내려받지 않습니다.
    messages: (await import(`./messages/${locale}.json`)).default,
  };
});
