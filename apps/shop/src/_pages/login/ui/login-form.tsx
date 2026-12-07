// 'use client': 제출과 오류 표시를 다루는 폼이라 클라이언트 컴포넌트입니다.
'use client';

// FormEvent: 제출 이벤트의 타입.
import { type FormEvent } from 'react';
// 번역을 읽는 훅입니다.
import { useTranslations } from 'next-intl';

// 이메일 형식 검사 함수입니다(Mock 서버와 같은 함수를 씁니다).
import { isValidEmail } from '@snb/domain';
// 중복 제출을 막는 잠금 훅입니다(공용 패키지).
import { useSubmitLock } from '@snb/react-kit';

// 로그인 요청 훅입니다.
import { useLogin } from '@/entities/session';
// 실패 응답 오류 클래스입니다.
import { ApiRequestError } from '@/shared/api';
// 언어 경로를 붙여 주는 Link와 router입니다.
import { Link, useRouter } from '@/shared/i18n';
// 버튼·오류 요약·비밀번호 칸·입력 칸과, 폼 오류 상태를 묶은 훅입니다.
import { Button, ErrorSummary, PasswordField, TextField, useFormErrors } from '@/shared/ui';

// 이 폼의 칸 이름입니다.
type Field = 'email' | 'password';

/**
 * 로그인 폼입니다. next는 로그인 뒤 돌아갈 주소(이미 안전한지 검사된 값)입니다.
 */
export function LoginForm({ next }: { next: string }) {
  // 'Auth' 묶음의 번역입니다.
  const t = useTranslations('Auth');
  // 로그인 뒤 이동하는 데 씁니다.
  const router = useRouter();
  // 로그인 요청입니다.
  const login = useLogin();
  // 칸별 오류 문구(errors)·요약 제목(message)·요약 ref와, 오류를 보여 주며 요약으로 초점을 옮기는 show를 한 번에 받습니다.
  const { errors, message, summaryRef, show } = useFormErrors<Field>();
  // 중복 제출 잠금입니다.
  const lock = useSubmitLock();

  // 폼을 제출하면 불립니다.
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    // 페이지가 새로 고쳐지는 기본 동작을 막습니다.
    event.preventDefault();
    // 이미 요청 중이면 무시합니다.
    if (lock.isLocked()) return;
    // 이 폼은 입력값을 state로 들고 있지 않습니다(비제어 입력). 제출할 때 FormData로 한 번에 읽습니다.
    // 글자를 칠 때마다 다시 그리지 않아 가볍고, 코드도 짧습니다.
    const form = new FormData(event.currentTarget);
    // name="email"인 칸의 값입니다. 앞뒤 공백을 지웁니다.
    const email = String(form.get('email') ?? '').trim();
    // 비밀번호는 공백도 글자일 수 있어 지우지 않습니다.
    const password = String(form.get('password') ?? '');
    // 브라우저에서 먼저 검사합니다.
    const nextErrors: Partial<Record<Field, string>> = {};
    if (!isValidEmail(email)) nextErrors.email = t('errors.email');
    if (!password) nextErrors.password = t('errors.passwordRequired');
    // 틀린 칸이 있으면 보여 주고 끝냅니다.
    if (Object.keys(nextErrors).length > 0) return show(nextErrors, t('checkError'));

    // 잠그고 요청을 보냅니다.
    lock.acquire();
    login.mutate(
      { email, password },
      {
        // 성공하면 돌아갈 주소로 갑니다. replace라 뒤로 가기로 로그인 화면에 돌아오지 않습니다.
        onSuccess: () => router.replace(next),
        onError: (error) => {
          // 실패하면 잠금을 풀어 다시 시도할 수 있게 합니다.
          lock.release();
          // 401(이메일·비밀번호 불일치)이면 그 안내를, 그 밖에는 일반 오류 안내를 보여 줍니다.
          show({}, error instanceof ApiRequestError && error.status === 401 ? t('loginFailed') : t('genericError'));
        },
      },
    );
  };

  // 오류가 있는 칸만 추립니다.
  const fieldList = (Object.keys(errors) as Field[]).filter((field) => errors[field]);

  return (
    // noValidate로 브라우저 기본 검사를 끄고 우리 안내를 씁니다.
    <form noValidate onSubmit={handleSubmit} className="grid gap-5" aria-busy={login.isPending}>
      {/* 오류가 있으면 맨 위에 요약을 그립니다. */}
      {message ? (
        <ErrorSummary
          id="login-error-title"
          summaryRef={summaryRef}
          message={message}
          items={fieldList.map((field) => ({ fieldId: `login-${field}`, text: `${t(field)}: ${errors[field]}` }))}
        />
      ) : null}
      <TextField
        id="login-email"
        label={t('email')}
        name="email"
        type="email"
        // autoComplete="username": 비밀번호 관리자가 이 칸을 아이디로 알아봅니다.
        autoComplete="username"
        inputMode="email"
        required
        error={errors.email}
      />
      <PasswordField
        id="login-password"
        label={t('password')}
        name="password"
        // "current-password": 저장된 비밀번호를 채워 줍니다(가입 화면의 new-password와 구분).
        autoComplete="current-password"
        required
        error={errors.password}
      />
      {/* 요청 중에는 비활성화하고 글자를 바꿉니다. */}
      <Button type="submit" size="lg" disabled={login.isPending} className="h-12 rounded-sm text-base small-caps">
        {login.isPending ? t('submitting') : t('submitLogin')}
      </Button>
      <p className="text-center text-sm">
        {/* 가입 화면으로 가는 링크입니다. 돌아갈 주소가 기본값(/account)이 아니면 가입 화면에도 이어 줍니다. */}
        <Link
          href={{ pathname: '/signup', query: next === '/account' ? {} : { next } }}
          className="underline underline-offset-4"
        >
          {t('toSignup')}
        </Link>
      </p>
    </form>
  );
}
