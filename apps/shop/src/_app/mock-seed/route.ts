// 시드 묶음(도검·주문·버전 표)입니다. 하위 경로로 가져와 다른 Mock 코드가 따라오지 않게 합니다.
import { SEED_BUNDLE } from '@snb/mocks/seed-bundle';

/**
 * 브라우저 Mock API가 시작할 때 받는 시드(도검·주문·들어온 버전 표)를 JSON으로 내려 주는 라우트 핸들러입니다(/mock-seed.json).
 * 카탈로그 코드를 화면 자바스크립트에 싣지 않으려고 빌드할 때 JSON 파일로 만들어 둡니다.
 * 이름이 GET인 함수를 내보내면 Next.js가 GET 요청을 이 함수로 처리합니다.
 */
export function GET() {
  // 객체를 JSON 응답으로 바꿉니다.
  return Response.json(SEED_BUNDLE);
}
