// 이 파일은 Next.js의 약속된 이름입니다. 브라우저에서 앱 코드보다 먼저 한 번 실행됩니다.
// 모니터링(오류 수집) 시작 함수입니다.
import { initMonitoring } from '@/_app/monitoring';

// 화면이 그려지기 전에 난 오류도 놓치지 않도록 가장 먼저 모니터링을 켭니다.
initMonitoring();
