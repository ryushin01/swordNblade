import { apiErrorSchema } from './schemas';

import type { z } from 'zod';

export type ApiErrorBody = z.infer<typeof apiErrorSchema>;

/** Mock API가 오류 상태(4xx·5xx)로 답했을 때 던지는 오류. 본문은 ApiError 형식입니다. */
export class ApiRequestError extends Error {
  readonly status: number;
  readonly fields: Record<string, string>;
  /** 화면이 따로 안내해야 하는 오류 종류(예: price-changed) */
  readonly code?: ApiErrorBody['code'];
  /** price-changed일 때 서버가 다시 계산한 결제 금액 */
  readonly total?: number;
  /** out-of-stock일 때 재고가 모자란 도검과 남은 재고 */
  readonly swordId?: string;
  readonly stock?: number;

  constructor(status: number, body: Partial<ApiErrorBody>) {
    super(body.message ?? '요청을 처리하지 못했습니다.');
    this.name = 'ApiRequestError';
    this.status = status;
    this.fields = body.fields ?? {};
    this.code = body.code;
    this.total = body.total;
    this.swordId = body.swordId;
    this.stock = body.stock;
  }
}

/** 오류 응답 본문을 읽습니다. JSON이 아니거나 모양이 맞지 않으면 빈 값으로 봅니다. */
export function readApiError(data: unknown): Partial<ApiErrorBody> {
  const parsed = apiErrorSchema.partial().safeParse(data);
  return parsed.success ? parsed.data : {};
}
