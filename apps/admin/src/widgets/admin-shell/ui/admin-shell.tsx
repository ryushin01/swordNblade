// 'use client': 로그인 토큰(브라우저 저장소)을 읽는 클라이언트 컴포넌트입니다.
'use client';

// useEffect: 그린 뒤 실행(로그인 화면으로 보내기), useSyncExternalStore: 저장소의 토큰 읽기.
import { type ReactNode, useEffect, useSyncExternalStore } from 'react';
// 어드민 안 이동에 쓰는 Next.js 링크입니다.
import Link from 'next/link';
// 지금 주소와 이동 도구입니다.
import { usePathname, useRouter } from 'next/navigation';
// 메뉴 옆 아이콘입니다.
import { BookOutlined, ExportOutlined } from '@ant-design/icons';

// 칼날 로고입니다.
import { BladeMark } from '@snb/sword-art';

// API 클라이언트입니다(로그아웃 요청).
import { api } from '@/shared/api';
// 어드민 공통 설정입니다.
import { SITE } from '@/shared/config';
// 로그인 토큰을 읽고·쓰고·구독하는 함수입니다.
import { getAdminToken, setAdminToken, subscribeAdminToken } from '@/shared/lib';

// 관리 메뉴 항목입니다.
const ITEMS = [
  { href: '/', label: '대시보드' },
  { href: '/products', label: '상품' },
  { href: '/orders', label: '주문' },
  { href: '/users', label: '회원' },
  { href: '/settings', label: '관세·환율 설정' },
] as const;

/**
 * 지금 주소가 그 메뉴에 해당하는지 봅니다. 대시보드('/')는 정확히 같을 때만, 나머지는 그 주소로 시작하면 해당합니다.
 */
function isCurrent(pathname: string, href: string): boolean {
  return href === '/' ? pathname === '/' : pathname.startsWith(href);
}

/**
 * 모든 관리 화면을 감싸는 껍데기입니다: 로그인 확인, 상단 안내 띠, 로고·메뉴·로그아웃.
 */
export function AdminShell({ children }: { children: ReactNode }) {
  // 지금 주소와 이동 도구입니다.
  const pathname = usePathname();
  const router = useRouter();
  // 로그인 토큰입니다. 서버 렌더에서는 로그인 여부를 모르므로 undefined로 두고 아무것도 그리지 않습니다.
  // 값이 셋입니다: undefined(아직 모름), null(로그아웃), 문자열(로그인).
  const token = useSyncExternalStore(subscribeAdminToken, getAdminToken, () => undefined);
  // 로그인 화면인지입니다.
  const isLogin = pathname.startsWith('/login');

  // 로그아웃 상태로 로그인 화면이 아닌 곳에 있으면 로그인 화면으로 보냅니다. 화면 이동은 렌더 중이 아니라 effect에서 합니다.
  useEffect(() => {
    if (token === null && !isLogin) router.replace('/login');
  }, [token, isLogin, router]);

  // 로그인 화면은 메뉴 없이 그대로 보여 줍니다.
  if (isLogin) return <>{children}</>;
  // 토큰이 없으면(모름·로그아웃) 아무것도 그리지 않습니다. 보호된 내용이 잠깐 비치지 않게 합니다.
  if (!token) return null;

  // 로그아웃: Mock 서버의 세션을 지우고, 성공·실패와 상관없이(finally) 이 기기의 토큰을 지웁니다.
  const logout = () => {
    void api.adminLogout(undefined).finally(() => setAdminToken(null));
  };

  return (
    <div className="admin-shell">
      {/* 본문 바로가기 링크입니다. Tab으로 초점이 오면 보입니다. */}
      <a href="#main" className="skip-link">
        본문 바로가기
      </a>
      {/* 데모 화면이라는 안내 띠입니다. */}
      <p className="admin-banner">
        <span className="admin-banner__accent">Mock API</span>
        <span>포트폴리오용 가상 쇼핑몰 관리 화면</span>
        <span className="admin-banner__badge">데모</span>
      </p>
      <header className="admin-header">
        {/* 로고는 대시보드로 가는 링크입니다. 그림뿐이라 aria-label로 이름을 붙입니다. */}
        <Link href="/" className="admin-logo" aria-label="Sword & Blade 어드민 대시보드">
          <BladeMark className="admin-mark" />
        </Link>
        {/* 관리 메뉴입니다. */}
        <nav aria-label="관리 메뉴" className="admin-nav">
          <ul>
            {ITEMS.map((item) => (
              <li key={item.href}>
                {/* 지금 화면에 해당하는 메뉴에 aria-current="page"를 붙입니다. CSS가 이 속성을 보고 강조합니다. */}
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
            {/* 마우스를 올리면 보이는 말풍선입니다. 이름은 aria-label이 이미 알려 주므로 숨깁니다. */}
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
      {/* 본문 영역입니다. 바로가기 링크가 초점을 옮길 수 있게 tabIndex={-1}을 둡니다. */}
      <main id="main" tabIndex={-1} className="admin-main">
        {children}
      </main>
    </div>
  );
}
