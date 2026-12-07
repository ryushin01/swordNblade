// 'use client': Ant Design 컴포넌트를 쓰는 클라이언트 컴포넌트입니다.
'use client';

// 어드민 안 이동에 쓰는 링크입니다.
import Link from 'next/link';
// 결과 화면 컴포넌트입니다.
import { Result } from 'antd';

/**
 * 없는 주소일 때의 화면입니다. 관리 메뉴는 그대로 있고 대시보드로 돌아갈 수 있습니다.
 */
export function NotFoundPage() {
  return (
    <Result
      status="404"
      // 화면 제목이 되도록 <h1>을 직접 넣습니다.
      title={<h1 style={{ fontSize: 24, margin: 0 }}>페이지를 찾을 수 없습니다</h1>}
      subTitle="주소를 확인하거나 대시보드로 돌아가세요."
      extra={<Link href="/">대시보드로 가기</Link>}
    />
  );
}
