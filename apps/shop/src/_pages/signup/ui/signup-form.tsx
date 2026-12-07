// 'use client': 제출과 오류 표시를 다루는 폼이라 클라이언트 컴포넌트입니다.
'use client';

// FormEvent: 제출 이벤트의 타입.
import { type FormEvent } from 'react';
// 번역을 읽는 훅입니다.
import { useTranslations } from 'next-intl';

// 이메일·비밀번호 형식 검사 함수입니다. Mock 서버도 같은 함수로 검사해 두 곳의 기준이 어긋나지 않습니다.
import { isValidEmail, isValidPassword } from '@snb/domain';
// 중복 제출을 막는 잠금 훅입니다(공용 패키지).
import { useSubmitLock } from '@snb/react-kit';

// 가입 요청 훅입니다.
import { useSignup } from '@/entities/session';
// 실패 응답 오류 클래스입니다.
import { ApiRequestError } from '@/shared/api';
// 언어 경로를 붙여 주는 Link와 router입니다.
import { Link, useRouter } from '@/shared/i18n';
// 버튼·오류 요약·비밀번호 칸·입력 칸과, 폼 오류 상태를 묶은 훅입니다.
import { Button, ErrorSummary, PasswordField, TextField, useFormErrors } from '@/shared/ui';

// 이 폼의 칸 이름과 화면 순서입니다.
type Field = 'name' | 'email' | 'password' | 'passwordConfirm';
const ORDER: Field[] = ['name', 'email', 'password', 'passwordConfirm'];

/**
 * 회원 가입 폼입니다. next는 가입 뒤 돌아갈 주소입니다. 가입하면 바로 로그인된 상태가 됩니다.
 */
export function SignupForm({ next }: { next: string }) {
  // 'Auth' 묶음의 번역입니다.
  const t = useTranslations('Auth');
  // 가입 뒤 이동하는 데 씁니다.
  const router = useRouter();
  // 가입 요청입니다.
  const signup = useSignup();
  // 칸별 오류 문구·요약 제목·요약 ref와 오류 보여 주기(show)를 한 번에 받습니다.
  const { errors, message, summaryRef, show } = useFormErrors<Field>();
  // 중복 제출 잠금입니다.
  const lock = useSubmitLock();

  // 폼을 제출하면 불립니다.
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    // 페이지가 새로 고쳐지는 기본 동작을 막습니다.
    event.preventDefault();
    // 이미 요청 중이면 무시합니다.
    if (lock.isLocked()) return;
    // 입력값은 제출할 때 FormData로 한 번에 읽습니다(비제어 입력).
    const form = new FormData(event.currentTarget);
    const name = String(form.get('name') ?? '').trim();
    const email = String(form.get('email') ?? '').trim();
    // 비밀번호는 공백도 글자일 수 있어 trim하지 않습니다.
    const password = String(form.get('password') ?? '');
    const confirm = String(form.get('passwordConfirm') ?? '');
    // 브라우저에서 먼저 검사합니다.
    const nextErrors: Partial<Record<Field, string>> = {};
    if (!name) nextErrors.name = t('errors.name');
    if (!isValidEmail(email)) nextErrors.email = t('errors.email');
    if (!isValidPassword(password)) nextErrors.password = t('errors.password');
    // 비밀번호와 확인 칸이 같은지 봅니다.
    if (password !== confirm) nextErrors.passwordConfirm = t('errors.passwordConfirm');
    // 틀린 칸이 있으면 보여 주고 끝냅니다.
    if (Object.keys(nextErrors).length > 0) return show(nextErrors, t('checkError'));

    // 잠그고 요청을 보냅니다. 확인 칸의 값은 서버에 보내지 않습니다.
    lock.acquire();
    signup.mutate(
      { name, email, password },
      {
        // 성공하면 돌아갈 주소로 갑니다.
        onSuccess: () => router.replace(next),
        onError: (error) => {
          // 실패하면 잠금을 풉니다.
          lock.release();
          // 409(충돌): 이미 가입된 이메일입니다. 이메일 칸의 오류로 보여 줍니다.
          if (error instanceof ApiRequestError && error.status === 409) {
            show({ email: t('errors.emailTaken') }, t('checkError'));
            // 422(검증 실패): 서버가 알려 준 칸만 표시하고, 문구는 화면 언어로 씁니다.
          } else if (error instanceof ApiRequestError && error.status === 422) {
            const fields = ORDER.filter((field) => field in error.fields);
            show(Object.fromEntries(fields.map((field) => [field, t(`errors.${field}`)])), t('checkError'));
            // 그 밖의 오류는 일반 안내를 보여 줍니다.
          } else {
            show({}, t('genericError'));
          }
        },
      },
    );
  };

  // 오류가 있는 칸을 화면 순서대로 추립니다.
  const fieldList = ORDER.filter((field) => errors[field]);

  return (
    <form noValidate onSubmit={handleSubmit} className="grid gap-5" aria-busy={signup.isPending}>
      {/* 오류가 있으면 맨 위에 요약을 그립니다. */}
      {message ? (
        <ErrorSummary
          id="signup-error-title"
          summaryRef={summaryRef}
          message={message}
          items={fieldList.map((field) => ({ fieldId: `signup-${field}`, text: `${t(field)}: ${errors[field]}` }))}
        />
      ) : null}
      {/* autoComplete="name": 브라우저가 저장된 이름을 채워 줄 수 있습니다. */}
      <TextField id="signup-name" label={t('name')} name="name" autoComplete="name" required error={errors.name} />
      <TextField
        id="signup-email"
        label={t('email')}
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        required
        error={errors.email}
      />
      {/* autoComplete="new-password": 비밀번호 관리자가 "새 비밀번호"로 알아보고 강한 비밀번호를 제안·저장합니다. */}
      <PasswordField
        id="signup-password"
        label={t('password')}
        name="password"
        autoComplete="new-password"
        hint={t('passwordHint')}
        required
        error={errors.password}
      />
      {/* 확인 칸도 같은 종류로 알려 줍니다. */}
      <PasswordField
        id="signup-passwordConfirm"
        label={t('passwordConfirm')}
        name="passwordConfirm"
        autoComplete="new-password"
        required
        error={errors.passwordConfirm}
      />
      {/* 요청 중에는 비활성화하고 글자를 바꿉니다. */}
      <Button type="submit" size="lg" disabled={signup.isPending} className="h-12 rounded-sm text-base small-caps">
        {signup.isPending ? t('submitting') : t('submitSignup')}
      </Button>
      <p className="text-center text-sm">
        {/* 로그인 화면으로 가는 링크입니다. 돌아갈 주소가 기본값이 아니면 이어 줍니다. */}
        <Link
          href={{ pathname: '/login', query: next === '/account' ? {} : { next } }}
          className="underline underline-offset-4"
        >
          {t('toLogin')}
        </Link>
      </p>
    </form>
  );
}
