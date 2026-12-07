// MSW의 핸들러·응답 도구입니다.
import { http, HttpResponse } from 'msw';

// 요청의 로그인 토큰으로 회원을 찾는 함수입니다.
import { findSessionUser } from './auth-handlers';

// DB와 저장된 후기의 타입입니다.
import type { Db, StoredReview } from './db';
// 화면에 주는 후기의 타입입니다.
import type { Review } from '@snb/domain';

/**
 * 공개되는 이름은 가립니다. 김가상 → 김*상, 김가 → 김*
 */
export function maskName(name: string): string {
  // 글자 단위로 나눕니다. 전개 문법은 이모지 같은 글자도 한 글자로 셉니다.
  const chars = [...name.trim()];
  if (chars.length <= 1) return chars.join('');
  if (chars.length === 2) return `${chars[0]}*`;
  // 첫 글자와 끝 글자만 남기고 가운데를 *로 채웁니다. at(-1)은 마지막 원소입니다.
  return `${chars[0]}${'*'.repeat(chars.length - 2)}${chars.at(-1)}`;
}

/**
 * 후기 목록·작성 핸들러를 만듭니다.
 */
export function createReviewHandlers(db: Db, wait: () => Promise<unknown>) {
  // 실패 응답을 만드는 도우미입니다.
  const fail = (status: number, message: string, fields?: Record<string, string>) =>
    HttpResponse.json({ message, fields }, { status });
  // 주소의 값이 slug든 id든 도검을 찾습니다.
  const findSword = (key: string) => db.read().swords.find((sword) => sword.slug === key || sword.id === key);
  // 저장된 후기를 화면에 줄 모양으로 바꿉니다(이름 가리기, 프로필 사진 붙이기).
  const toPublic = (review: StoredReview): Review => {
    const user = db.read().users?.find((item) => item.id === review.userId);
    return {
      ...review,
      authorName: maskName(user?.name ?? '탈퇴한 회원'),
      ...(user?.avatarUrl ? { avatarUrl: user.avatarUrl } : {}),
    };
  };

  return [
    // 후기 목록: 그 도검의 후기를 최신순으로 줍니다.
    http.get<{ slug: string }>('*/api/swords/:slug/reviews', async ({ params }) => {
      await wait();
      const sword = findSword(params.slug);
      if (!sword) return fail(404, '상품을 찾을 수 없습니다.');
      const reviews = (db.read().reviews ?? [])
        .filter((review) => review.swordId === sword.id)
        // ISO 날짜 글자는 글자 비교만으로 시간순 정렬이 됩니다.
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      return HttpResponse.json(reviews.map(toPublic));
    }),

    // 후기 쓰기: 로그인한 회원이, 산 도검에, 한 번만 쓸 수 있습니다.
    http.post<{ slug: string }>('*/api/swords/:slug/reviews', async ({ params, request }) => {
      await wait();
      const user = findSessionUser(db, request);
      if (!user) return fail(401, '로그인이 필요합니다.');
      const sword = findSword(params.slug);
      if (!sword) return fail(404, '상품을 찾을 수 없습니다.');
      const state = db.read();
      // 취소하지 않은 주문에 이 도검이 들어 있는지 봅니다.
      const purchased = state.orders.some(
        (order) =>
          order.userId === user.id &&
          order.status !== 'cancelled' &&
          order.lines.some((line) => line.swordId === sword.id),
      );
      if (!purchased) return fail(403, '구매한 회원만 후기를 쓸 수 있습니다.');
      // 같은 도검에 이미 쓴 후기가 있으면 409(충돌)로 답합니다.
      if (state.reviews?.some((review) => review.swordId === sword.id && review.userId === user.id)) {
        return fail(409, '이미 후기를 썼습니다.');
      }
      // 본문은 믿을 수 없는 입력이므로 unknown으로 받아 직접 검사합니다.
      const body = (await request.json().catch(() => null)) as { rating?: unknown; text?: unknown } | null;
      const rating = Number(body?.rating);
      const text = typeof body?.text === 'string' ? body.text.trim() : '';
      // 별점은 1~5의 정수, 내용은 1~500자여야 합니다. 아니면 422(입력값 오류)입니다.
      if (!Number.isInteger(rating) || rating < 1 || rating > 5 || text.length < 1 || text.length > 500) {
        return fail(422, '별점과 후기 내용을 확인해 주세요.');
      }
      const review: StoredReview = {
        id: crypto.randomUUID(),
        swordId: sword.id,
        userId: user.id,
        rating,
        text,
        createdAt: new Date().toISOString(),
      };
      // 저장하고 201(만들어짐)로 답합니다.
      db.write((current) => ({ ...current, reviews: [...(current.reviews ?? []), review] }));
      return HttpResponse.json(toPublic(review), { status: 201 });
    }),
  ];
}
