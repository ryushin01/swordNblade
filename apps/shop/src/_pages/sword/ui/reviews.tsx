// 'use client': 후기를 읽고 쓰는 클라이언트 컴포넌트입니다.
'use client';

// FormEvent: 제출 이벤트 타입, useId: 고유 id, useRef: 요소 참조·잠금, useState: 오류 상태.
import { type FormEvent, useId, useRef, useState } from 'react';
// flushSync: state 변경을 "지금 바로" 화면에 반영시키는 함수입니다. 꼭 필요할 때만 씁니다.
import { flushSync } from 'react-dom';
// 언어와 번역을 읽는 훅입니다.
import { useLocale, useTranslations } from 'next-intl';
// 토스트 알림입니다.
import { toast } from 'sonner';

// 중복 제출을 막는 잠금 훅입니다(공용 패키지).
import { useSubmitLock } from '@snb/react-kit';

// 회원 정보·내 주문·세션 훅과 저장소입니다.
import { useMe, useMyOrders, useSessionHydrated, useSessionStore } from '@/entities/session';
// 언어 경로를 붙여 주는 Link와 지금 주소 훅입니다.
import { Link, usePathname } from '@/shared/i18n';
// 프로필 사진과 버튼입니다.
import { Avatar, Button } from '@/shared/ui';

// 후기 읽기·쓰기 훅입니다.
import { useCreateReview, useReviews } from '../api/reviews';

// 타입만 가져옵니다.
import type { Locale, Review } from '@snb/domain';

/**
 * 후기 한 건입니다.
 */
function ReviewItem({ review }: { review: Review }) {
  // 번역과 화면 언어입니다.
  const t = useTranslations('Reviews');
  const locale = useLocale() as Locale;
  // 작성일을 화면 언어의 날짜 형식으로 바꿉니다.
  const date = new Intl.DateTimeFormat(locale === 'ko' ? 'ko-KR' : 'en-US', { dateStyle: 'medium' }).format(
    new Date(review.createdAt),
  );
  return (
    <li className="flex gap-4 border-b border-line py-5 last:border-b-0">
      {/* 작성자 사진(없으면 이름 첫 글자)입니다. */}
      <Avatar src={review.avatarUrl} name={review.authorName} />
      <div className="grid min-w-0 gap-1">
        <p className="flex flex-wrap items-baseline gap-x-3">
          <span>{review.authorName}</span>
          <span className="text-sm text-ink-muted">{date}</span>
        </p>
        {/* 별점입니다. 별 글자(★☆)는 화면 낭독기가 어색하게 읽으므로 숨기고, */}
        <p className="text-accent">
          <span aria-hidden="true">{'★'.repeat(review.rating) + '☆'.repeat(5 - review.rating)}</span>
          {/* '5점 만점에 4점' 같은 글자를 대신 읽어 줍니다. */}
          <span className="sr-only">{t('ratingOf', { n: review.rating })}</span>
        </p>
        {/* whitespace-pre-line: 후기 속 줄바꿈을 그대로 보여 줍니다. */}
        <p className="whitespace-pre-line leading-relaxed">{review.text}</p>
      </div>
    </li>
  );
}

// 후기 폼의 오류입니다. 어느 칸의 오류인지(field)와 문구를 함께 담습니다.
type ReviewError = { field: 'rating' | 'text'; message: string } | { field: 'submit'; message: string };

/**
 * 구매한 회원의 후기 폼입니다. 테스트에서 바로 그리려고 내보냅니다(슬라이스 공개 API에는 없음).
 */
export function ReviewForm({ slug }: { slug: string }) {
  // 번역과 후기 쓰기 요청입니다.
  const t = useTranslations('Reviews');
  const create = useCreateReview(slug);
  // 지금 보여 줄 오류입니다. 한 번에 하나만 알립니다.
  const [error, setError] = useState<ReviewError | null>(null);
  // 중복 제출 잠금입니다.
  const lock = useSubmitLock();
  // 오류 문구 요소의 id입니다. 칸과 연결하는 데 씁니다.
  const errorId = useId();
  // 오류가 났을 때 초점을 옮길 첫 별점 라디오와 글 칸입니다.
  const firstRatingRef = useRef<HTMLInputElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);

  // 폼을 제출하면 불립니다.
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (lock.isLocked()) return;
    // 입력값은 제출할 때 FormData로 읽습니다. 별점을 고르지 않았으면 Number(null) → 0입니다.
    const form = new FormData(event.currentTarget);
    const rating = Number(form.get('rating'));
    const text = String(form.get('text') ?? '').trim();
    // 틀린 칸에 오류를 잇고 그 칸으로 초점을 옮깁니다(KWCAG 7.3.1). 칸이 오류 문구를 함께 읽어 줍니다.
    // 초점이 닿을 때 오류 연결(aria-invalid·aria-describedby)이 이미 그려져 있도록 flushSync로 상태를 먼저 화면에 반영합니다.
    // (보통은 setState 뒤의 화면 반영이 나중에 일어나, 바로 focus()하면 오류 문구가 아직 없는 상태로 읽힙니다.)
    if (!rating) {
      flushSync(() => setError({ field: 'rating', message: t('errorRating') }));
      firstRatingRef.current?.focus();
      return;
    }
    // 글이 비어 있는 경우도 같은 방식입니다.
    if (!text) {
      flushSync(() => setError({ field: 'text', message: t('errorText') }));
      textRef.current?.focus();
      return;
    }
    // 검사를 통과했으면 오류를 지우고 잠근 뒤 보냅니다.
    setError(null);
    lock.acquire();
    create.mutate(
      { rating, text },
      {
        // 성공하면 이 폼이 사라지므로(이미 쓴 회원 안내로 바뀜) 잠금은 실패했을 때만 풉니다.
        onSuccess: () => toast.success(t('saved')),
        onError: () => {
          lock.release();
          setError({ field: 'submit', message: t('failed') });
        },
      },
    );
  };

  return (
    <form noValidate onSubmit={handleSubmit} className="grid gap-4">
      <h3 className="text-carved text-lg">{t('formTitle')}</h3>
      {/* 별점 묶음입니다. 오류가 있으면 묶음 전체에 오류 문구를 연결합니다. */}
      <fieldset className="grid gap-1.5" aria-describedby={error?.field === 'rating' ? errorId : undefined}>
        <legend className="text-sm">{t('rating')}</legend>
        <div className="flex flex-wrap gap-x-4">
          {/* 5점부터 1점까지 라디오 버튼을 그립니다. */}
          {[5, 4, 3, 2, 1].map((n, index) => (
            <label key={n} className="inline-flex min-h-11 items-center gap-1.5">
              <input
                // 첫 번째 라디오에만 ref를 붙입니다. ref에 undefined를 주면 붙이지 않습니다.
                ref={index === 0 ? firstRatingRef : undefined}
                type="radio"
                name="rating"
                value={n}
                // 별점을 고르면 별점 오류를 지웁니다. `조건 && 실행`은 조건이 참일 때만 실행하는 짧은 표기입니다.
                onChange={() => error?.field === 'rating' && setError(null)}
              />
              {t('ratingOption', { n })}
            </label>
          ))}
        </div>
        {/* 별점 오류 문구입니다. */}
        {error?.field === 'rating' ? (
          <p id={errorId} className="text-sm text-danger">
            {error.message}
          </p>
        ) : null}
      </fieldset>
      <div className="grid gap-1.5">
        {/* 글 칸의 레이블입니다. */}
        <label htmlFor="review-text" className="text-sm">
          {t('text')}
        </label>
        <textarea
          ref={textRef}
          id="review-text"
          name="text"
          rows={4}
          // 500자까지만 적을 수 있습니다.
          maxLength={500}
          // 내용을 고치면 별점처럼 오류를 지웁니다(고친 칸이 계속 틀렸다고 읽히지 않게).
          onChange={() => error?.field === 'text' && setError(null)}
          aria-invalid={error?.field === 'text' ? true : undefined}
          // 도움말은 늘 연결하고, 오류가 있으면 오류 문구도 함께 연결합니다.
          aria-describedby={error?.field === 'text' ? `review-text-hint ${errorId}` : 'review-text-hint'}
          className="rounded-sm border border-input bg-wall-raised p-3 text-base aria-invalid:border-2 aria-invalid:border-danger"
        />
        <p id="review-text-hint" className="text-sm text-ink-muted">
          {t('hint')}
        </p>
        {/* 글 칸 오류 문구입니다. */}
        {error?.field === 'text' ? (
          <p id={errorId} className="text-sm text-danger">
            {error.message}
          </p>
        ) : null}
      </div>
      {/* 보내지 못한 오류는 고칠 칸이 없으므로 role="alert"로 바로 알립니다. */}
      {error?.field === 'submit' ? (
        <p role="alert" className="text-sm text-danger">
          {error.message}
        </p>
      ) : null}
      <div>
        <Button type="submit" disabled={create.isPending} className="min-h-11 rounded-sm">
          {create.isPending ? t('submitting') : t('submit')}
        </Button>
      </div>
    </form>
  );
}

/**
 * 후기 구역입니다. 구매한 회원만 쓸 수 있고, 지어낸 후기는 넣지 않으므로 처음에는 비어 있습니다.
 */
export function Reviews({ slug, swordId }: { slug: string; swordId: string }) {
  // 번역과 지금 주소(로그인 뒤 돌아올 곳)입니다.
  const t = useTranslations('Reviews');
  const pathname = usePathname();
  // 이 도검의 후기 목록입니다.
  const { data: reviews, isPending: reviewsPending } = useReviews(slug);
  // 로그인 토큰, 세션 불러오기 여부, 회원 정보, 내 주문입니다.
  const token = useSessionStore((state) => state.token);
  const sessionReady = useSessionHydrated();
  const me = useMe();
  const orders = useMyOrders();
  // 취소하지 않은 주문 가운데 이 도검이 들어 있는 것이 있으면 구매한 것입니다.
  const purchased = orders.data?.some(
    (order) => order.status !== 'cancelled' && order.lines.some((line) => line.swordId === swordId),
  );
  // 내가 이미 쓴 후기가 있는지입니다.
  const written = reviews?.some((review) => review.userId === me.data?.id);

  // 목록 아래에 보여 줄 안내입니다. 기본은 "로그인하면 쓸 수 있습니다"이고, 아래에서 상황에 맞게 바꿉니다.
  let action = (
    <p className="text-sm text-ink-muted">
      {t('needLogin')}{' '}
      <Link
        // 로그인 뒤 이 화면으로 돌아오도록 next에 지금 주소를 붙입니다.
        href={{ pathname: '/login', query: { next: pathname } }}
        className="inline-flex min-h-6 items-center underline underline-offset-4"
      >
        {t('login')}
      </Link>
    </p>
  );
  // 로그인 여부와 구매 내역을 알기 전에는 엇갈린 안내가 깜빡이지 않게 불러오는 중으로 둡니다.
  const settling = !sessionReady || reviewsPending || (token && (me.isPending || (me.data && orders.isPending)));
  if (settling) {
    action = (
      <p role="status" className="text-sm text-ink-muted">
        {t('loading')}
      </p>
    );
    // 로그인한 회원이면: 이미 썼음 → 폼(구매함) → 구매해야 쓸 수 있음 순서로 고릅니다.
  } else if (me.data) {
    if (written) action = <p className="text-sm text-ink-muted">{t('already')}</p>;
    else if (purchased) action = <ReviewForm slug={slug} />;
    else action = <p className="text-sm text-ink-muted">{t('needPurchase')}</p>;
  }

  return (
    <section aria-labelledby="reviews-title" className="mx-auto grid max-w-3xl gap-6 px-4 py-12 sm:px-8">
      {/* 제목 옆에 후기 수를 붙입니다. */}
      <h2 id="reviews-title" className="text-carved text-center text-2xl">
        {t('title')}
        {reviews && reviews.length > 0 ? (
          <span className="ml-2 text-base">{t('count', { count: reviews.length })}</span>
        ) : null}
      </h2>
      {/* 후기가 있으면 목록을, 없으면 "아직 없음"을 보여 줍니다. */}
      {reviews && reviews.length > 0 ? (
        <ul>
          {reviews.map((review) => (
            <ReviewItem key={review.id} review={review} />
          ))}
        </ul>
      ) : (
        <p className="text-center text-ink-muted">{t('empty')}</p>
      )}
      {/* 위에서 정한 안내(또는 폼)입니다. */}
      {action}
    </section>
  );
}
