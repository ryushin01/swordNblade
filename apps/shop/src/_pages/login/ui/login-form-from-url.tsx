// 'use client': 브라우저 주소의 검색 조건을 읽으므로 클라이언트 컴포넌트입니다.
'use client';

// 주소의 ?뒤 값을 읽는 훅입니다.
import { useSearchParams } from 'next/navigation';

// 돌아갈 주소가 안전한 내부 경로인지 검사하는 함수입니다.
import { safeNextPath } from '@/shared/lib';

// 로그인 폼입니다.
import { LoginForm } from './login-form';

/**
 * 정적 내보내기용입니다. 로그인 뒤 돌아갈 주소(?next=)를 브라우저에서 읽습니다.
 */
export function LoginFormFromUrl() {
  const params = useSearchParams();
  // 주소의 next 값을 검사해 넘깁니다(외부 주소면 /account로 바뀜).
  return <LoginForm next={safeNextPath(params.get('next'))} />;
}
