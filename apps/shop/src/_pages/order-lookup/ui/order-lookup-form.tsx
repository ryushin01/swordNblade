// 'use client': 제출과 오류 표시를 다루는 폼이라 클라이언트 컴포넌트입니다.
'use client';

// FormEvent: 제출 이벤트의 타입.
import { type FormEvent } from 'react';
// 번역을 읽는 훅입니다.
import { useTranslations } from 'next-intl';

// 이메일 형식 검사 함수입니다.
import { isValidEmail } from '@snb/domain';
// 중복 제출을 막는 잠금 훅입니다(공용 패키지).
import { useSubmitLock } from '@snb/react-kit';

// 주문 조회 요청 훅입니다.
import { useLookupOrder } from '@/entities/order';
// 실패 응답 오류 클래스입니다.
import { ApiRequestError } from '@/shared/api';
// 언어 경로를 붙여 주는 Link와 router입니다.
import { Link, useRouter } from '@/shared/i18n';
// 버튼·오류 요약·입력 칸과, 폼 오류 상태를 묶은 훅입니다.
import { Button, ErrorSummary, TextField, useFormErrors } from '@/shared/ui';

// 이 폼의 칸 이름과 화면 순서입니다.
type Field = 'id' | 'email';
const ORDER: Field[] = ['id', 'email'];

/**
 * 주문번호와 이메일로 주문을 찾아 주문 확인 화면으로 갑니다. 찾으면 받은 주문 키를 이 기기에 남겨 다시 열 수 있습니다.
 * 틀렸을 때 어느 칸이 틀렸는지는 밝히지 않습니다(남의 주문번호나 이메일을 짐작하지 못하게).
 */
export function OrderLookupForm() {
  // 'Lookup' 묶음의 번역입니다.
  const t = useTranslations('Lookup');
  // 찾은 뒤 주문 확인 화면으로 가는 데 씁니다.
  const router = useRouter();
  // 주문 조회 요청입니다.
  const lookup = useLookupOrder();
  // 칸별 오류 문구·요약 제목·요약 ref와, 오류 보여 주기(show)·지우기(clear)를 한 번에 받습니다.
  const { errors, message, summaryRef, show, clear } = useFormErrors<Field>();
  // isPending은 다음 렌더에야 바뀌므로 빠른 연속 클릭은 ref로 막습니다. 찾으면 화면을 떠나므로 실패했을 때만 풉니다.
  const lock = useSubmitLock();

  // 폼을 제출하면 불립니다.
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    // 페이지가 새로 고쳐지는 기본 동작을 막습니다.
    event.preventDefault();
    if (lock.isLocked()) return;
    // 입력값은 제출할 때 FormData로 한 번에 읽습니다(비제어 입력).
    const form = new FormData(event.currentTarget);
    const id = String(form.get('id') ?? '').trim();
    const email = String(form.get('email') ?? '').trim();
    // 브라우저에서 먼저 검사합니다.
    const nextErrors: Partial<Record<Field, string>> = {};
    if (!id) nextErrors.id = t('errors.id');
    if (!isValidEmail(email)) nextErrors.email = t('errors.email');
    // 틀린 칸이 있으면 보여 주고 끝냅니다.
    if (Object.keys(nextErrors).length > 0) return show(nextErrors, t('checkError'));

    lock.acquire();
    // 고쳐서 다시 보낼 때는 앞서 보인 오류를 지웁니다(고친 칸이 응답을 기다리는 동안에도 틀렸다고 표시되지 않게).
    clear();
    lookup.mutate(
      { id, email },
      {
        // 찾으면 주문 확인 화면으로 갑니다. 주문 키는 요청 훅(useLookupOrder)이 이미 저장했습니다.
        onSuccess: (found) => router.push(`/orders/${encodeURIComponent(found.id)}`),
        onError: (error) => {
          // 실패하면 잠금을 풉니다.
          lock.release();
          // 404면 "찾을 수 없음"(어느 칸이 틀렸는지는 말하지 않음), 그 밖에는 일반 오류 안내입니다.
          show({}, error instanceof ApiRequestError && error.status === 404 ? t('notFound') : t('genericError'));
        },
      },
    );
  };

  // 오류가 있는 칸을 화면 순서대로 추립니다.
  const fieldList = ORDER.filter((field) => errors[field]);

  return (
    <form noValidate onSubmit={handleSubmit} className="grid gap-5" aria-busy={lookup.isPending}>
      {/* 오류가 있으면 맨 위에 요약을 그립니다. */}
      {message ? (
        <ErrorSummary
          id="lookup-error-title"
          summaryRef={summaryRef}
          message={message}
          items={fieldList.map((field) => ({ fieldId: `lookup-${field}`, text: `${t(field)}: ${errors[field]}` }))}
        />
      ) : null}
      <TextField
        id="lookup-id"
        label={t('id')}
        name="id"
        // 주문번호는 자동 완성·자동 대문자 변환·맞춤법 검사가 방해가 되므로 끄거나 맞춥니다.
        autoComplete="off"
        // 모바일 자판이 대문자로 시작하게 합니다(주문번호는 SNB-… 형식).
        autoCapitalize="characters"
        spellCheck={false}
        hint={t('idHint')}
        required
        error={errors.id}
      />
      <TextField
        id="lookup-email"
        label={t('email')}
        name="email"
        type="email"
        // 브라우저가 저장된 이메일을 채워 줄 수 있게 합니다.
        autoComplete="email"
        inputMode="email"
        hint={t('emailHint')}
        required
        error={errors.email}
      />
      {/* 요청 중에는 비활성화하고 글자를 바꿉니다. */}
      <Button type="submit" size="lg" disabled={lookup.isPending} className="h-12 rounded-sm text-base small-caps">
        {lookup.isPending ? t('submitting') : t('submit')}
      </Button>
      <p className="text-center text-sm">
        {/* 회원은 내 계정에서 주문을 볼 수 있다는 링크입니다. */}
        <Link href="/account" className="underline underline-offset-4">
          {t('accountLink')}
        </Link>
      </p>
    </form>
  );
}
