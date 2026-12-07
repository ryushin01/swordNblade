// 오류 응답 본문의 스키마입니다.
import { apiErrorSchema } from './schemas';

// zod의 타입 도구입니다.
import type { z } from 'zod';

// 스키마에서 타입을 뽑습니다(z.infer). 스키마를 고치면 타입도 따라옵니다.
export type ApiErrorBody = z.infer<typeof apiErrorSchema>;

/**
 * Mock API가 오류 상태(4xx·5xx)로 답했을 때 던지는 오류입니다. 본문은 ApiError 형식입니다.
 * Error를 상속(extends)해 보통 오류처럼 던지고 잡을 수 있으면서, 상태 코드 같은 추가 정보를 담습니다.
 */
export class ApiRequestError extends Error {
  // HTTP 상태 코드입니다(404·422 등).
  readonly status: number;
  // 칸 이름 → 오류 문구입니다. 입력값 검사에 걸린 칸을 알려 줍니다.
  readonly fields: Record<string, string>;
  // 화면이 따로 안내해야 하는 오류 종류입니다(예: price-changed).
  readonly code?: ApiErrorBody['code'];
  // price-changed일 때 서버가 다시 계산한 결제 금액입니다.
  readonly total?: number;
  // out-of-stock일 때 재고가 모자란 도검과 남은 재고입니다.
  readonly swordId?: string;
  readonly stock?: number;

  constructor(status: number, body: Partial<ApiErrorBody>) {
    // 부모(Error)에 오류 문구를 넘깁니다.
    super(body.message ?? '요청을 처리하지 못했습니다.');
    // 오류 이름을 정해 두면 콘솔과 모니터링에서 구분하기 쉽습니다.
    this.name = 'ApiRequestError';
    this.status = status;
    this.fields = body.fields ?? {};
    this.code = body.code;
    this.total = body.total;
    this.swordId = body.swordId;
    this.stock = body.stock;
  }
}

/**
 * 오류 응답 본문을 읽습니다. JSON이 아니거나 모양이 맞지 않으면 빈 값으로 봅니다.
 */
export function readApiError(data: unknown): Partial<ApiErrorBody> {
  // partial(): 모든 속성을 선택으로 바꿉니다. safeParse: 실패해도 예외를 던지지 않고 결과로 알려 줍니다.
  const parsed = apiErrorSchema.partial().safeParse(data);
  return parsed.success ? parsed.data : {};
}
