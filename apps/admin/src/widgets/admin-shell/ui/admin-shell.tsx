'use client';

import { type ReactNode, useEffect, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { BookOutlined, ExportOutlined } from '@ant-design/icons';

import { BladeMark } from '@snb/sword-art';

import { apiFetch } from '@/shared/api';
import { SITE } from '@/shared/config';
import { getAdminToken, setAdminToken, subscribeAdminToken } from '@/shared/lib';

const ITEMS = [
  { href: '/', label: '대시보드' },
  { href: '/products', label: '상품' },
  { href: '/orders', label: '주문' },
  { href: '/users', label: '회원' },
  { href: '/settings', label: '관세·환율 설정' },
] as const;

function isCurrent(pathname: string, href: string): boolean {
  return href === '/' ? pathname === '/' : pathname.startsWith(href);
}

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  // 서버 렌더에서는 로그인 여부를 모르므로 undefined로 두고 아무것도 그리지 않습니다.
  const token = useSyncExternalStore(subscribeAdminToken, getAdminToken, () => undefined);
  const isLogin = pathname.startsWith('/login');

  useEffect(() => {
    if (token === null && !isLogin) router.replace('/login');
  }, [token, isLogin, router]);

  if (isLogin) return <>{children}</>;
  if (!token) return null;

  const logout = () => {
    void apiFetch<void>('/api/admin/logout', { method: 'POST' }).finally(() => setAdminToken(null));
  };

  return (
    <div className="admin-shell">
      <a href="#main" className="skip-link">
        본문 바로가기
      </a>
      <p className="admin-banner">
        <span className="admin-banner__accent">Mock API</span>
        <span>포트폴리오용 가상 쇼핑몰 관리 화면</span>
        <span className="admin-banner__badge">데모</span>
      </p>
      <header className="admin-header">
        <Link href="/" className="admin-logo" aria-label="Sword & Blade 어드민 대시보드">
          <BladeMark className="admin-mark" />
        </Link>
        <nav aria-label="관리 메뉴" className="admin-nav">
          <ul>
            {ITEMS.map((item) => (
              <li key={item.href}>
                <Link href={item.href} aria-current={isCurrent(pathname, item.href) ? 'page' : undefined}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="admin-actions">
          {/* 쇼핑몰은 다른 앱(zone)이라 Next Link가 아닌 일반 링크로 이동합니다. */}
          <a href={SITE.shopUrl} className="admin-round-link" aria-label="쇼핑몰 보기">
            <ExportOutlined aria-hidden />
            <span className="admin-tip" aria-hidden>
              쇼핑몰 보기
            </span>
          </a>
          <div className="admin-split">
            <button type="button" className="admin-split__main" onClick={logout}>
              로그아웃
            </button>
            {/* Storybook은 next 라우트가 아닌 정적 파일이라 일반 링크로 엽니다. */}
            <a href={`${SITE.basePath}/storybook/`} className="admin-split__side" aria-label="어드민 Storybook">
              <BookOutlined aria-hidden />
              <span className="admin-tip" aria-hidden>
                Storybook
              </span>
            </a>
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="admin-main">
        {children}
      </main>
    </div>
  );
}
