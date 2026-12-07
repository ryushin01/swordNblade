// 'use client': 로그인 여부(브라우저의 토큰)에 따라 달라지므로 클라이언트 컴포넌트입니다.
'use client';

// 번역을 읽는 훅입니다.
import { useTranslations } from 'next-intl';
// 사람 모양 아이콘입니다.
import { UserRound } from 'lucide-react';

// 로그인한 회원 정보를 읽는 훅입니다.
import { useMe } from '@/entities/session';
// 언어 경로를 붙여 주는 Link입니다.
import { Link } from '@/shared/i18n';

// 머리글 아이콘 링크의 공통 모양입니다.
import { iconLinkClassName } from './count-badge';

/**
 * 로그인했으면 내 계정, 아니면 로그인으로 가는 링크입니다. 아이콘만 보이고 이름은 화면 낭독기에 읽힙니다.
 */
export function AccountLink() {
  // 'Header' 묶음의 번역을 읽습니다.
  const t = useTranslations('Header');
  // 회원 정보입니다. 로그인하지 않았으면 data가 없습니다.
  const me = useMe();
  // 회원 정보가 있으면 로그인한 것입니다. Boolean()으로 참/거짓으로 바꿉니다.
  const signedIn = Boolean(me.data);
  return (
    // 로그인 여부에 따라 갈 곳을 바꿉니다.
    <Link href={signedIn ? '/account' : '/login'} className={iconLinkClassName}>
      {/* 아이콘은 장식이라 숨기고(aria-hidden), */}
      <UserRound aria-hidden="true" className="size-[1.125rem]" strokeWidth={1.3} />
      {/* 숨긴 글자(sr-only)가 링크 이름이 됩니다. */}
      <span className="sr-only">{signedIn ? t('account') : t('login')}</span>
    </Link>
  );
}
