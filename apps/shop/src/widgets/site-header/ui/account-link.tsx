'use client';

import { useTranslations } from 'next-intl';
import { UserRound } from 'lucide-react';

import { useMe } from '@/entities/session';
import { Link } from '@/shared/i18n';

import { iconLinkClassName } from './count-badge';

/** 로그인했으면 내 계정, 아니면 로그인. 아이콘만 보이고 이름은 화면낭독기에 읽힙니다. */
export function AccountLink() {
  const t = useTranslations('Header');
  const me = useMe();
  const signedIn = Boolean(me.data);
  return (
    <Link href={signedIn ? '/account' : '/login'} className={iconLinkClassName}>
      <UserRound aria-hidden="true" className="size-[1.125rem]" strokeWidth={1.3} />
      <span className="sr-only">{signedIn ? t('account') : t('login')}</span>
    </Link>
  );
}
