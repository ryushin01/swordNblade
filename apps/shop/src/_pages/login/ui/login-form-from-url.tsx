'use client';

import { useSearchParams } from 'next/navigation';

import { safeNextPath } from '@/shared/lib';

import { LoginForm } from './login-form';

/** 정적 내보내기용. 로그인 뒤 돌아갈 주소(?next=)를 브라우저에서 읽습니다. */
export function LoginFormFromUrl() {
  const params = useSearchParams();
  return <LoginForm next={safeNextPath(params.get('next'))} />;
}
