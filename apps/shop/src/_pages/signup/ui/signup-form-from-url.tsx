'use client';

import { useSearchParams } from 'next/navigation';

import { safeNextPath } from '@/shared/lib';

import { SignupForm } from './signup-form';

/** 정적 내보내기용. 가입 뒤 돌아갈 주소(?next=)를 브라우저에서 읽습니다. */
export function SignupFormFromUrl() {
  const params = useSearchParams();
  return <SignupForm next={safeNextPath(params.get('next'))} />;
}
