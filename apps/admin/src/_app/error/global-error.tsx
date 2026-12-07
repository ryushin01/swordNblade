// 'use client': 오류 경계는 클라이언트 컴포넌트여야 합니다(Next.js 규칙).
'use client';

// 그린 뒤 실행하는 훅입니다.
import { useEffect } from 'react';

// 오류 화면이 받는 props 타입입니다.
import { type ErrorScreenProps } from './route-error';

// 루트 레이아웃이 그려지지 못했으므로 전역 스타일을 여기서 직접 불러옵니다.
import '../layout/global.css';

/**
 * 루트 레이아웃까지 그리지 못했을 때의 화면입니다(app/global-error.tsx). Ant Design 제공자가 없으므로 기본 요소로 문서를 직접 만듭니다.
 * 앱의 이동 기능까지 망가졌을 수 있어 대시보드로는 문서를 새로 받는 일반 링크로 갑니다.
 */
export function GlobalError({ error, retry }: ErrorScreenProps) {
  // 오류를 브라우저 콘솔에 남깁니다. 어드민은 오류 수집 서비스를 쓰지 않습니다.
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    // 어드민은 한국어만 지원합니다.
    <html lang="ko">
      <body>
        {/* React 19는 <title>을 어디에 적어도 <head>로 옮겨 줍니다. */}
        <title>화면을 그리지 못했습니다 · Sword &amp; Blade 어드민</title>
        <main
          // 클래스 대신 인라인 스타일을 씁니다. 스타일 시스템(Ant Design)이 망가진 상황에서도 보여야 하기 때문입니다.
          style={{
            minHeight: '100dvh',
            display: 'grid',
            alignContent: 'center',
            justifyItems: 'center',
            gap: 16,
            padding: 16,
            textAlign: 'center',
            fontFamily: 'system-ui, sans-serif',
          }}
        >
          <h1 style={{ fontSize: 24, margin: 0 }}>화면을 그리지 못했습니다</h1>
          <p style={{ margin: 0, color: 'rgba(0, 0, 0, 0.65)' }}>
            잠시 문제가 생겼습니다. 다시 시도하거나 대시보드로 돌아가 주세요.
          </p>
          <p style={{ margin: 0, display: 'flex', gap: 16, alignItems: 'center' }}>
            {/* 다시 시도 버튼입니다. 44px 높이로 누르기 좋게 합니다. */}
            <button type="button" onClick={() => retry()} style={{ minHeight: 44, padding: '0 16px' }}>
              다시 시도
            </button>
            {/* 일반 링크라 문서를 새로 받습니다. basePath(/admin)를 직접 적습니다. */}
            <a href="/admin" style={{ color: '#0958d9' }}>
              대시보드로 가기
            </a>
          </p>
        </main>
      </body>
    </html>
  );
}
